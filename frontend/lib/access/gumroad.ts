import type { AccessCode, CodeBook } from "@/lib/studio/quota";

/**
 * Pro codes bought on Gumroad (spec 035 S3, D2): the buyer's license key is the code. The server asks Gumroad's
 * license API whether the key was sold for one of our products and not refunded, disputed or charged back.
 * Pro runs `days` from the sale day. Answers are kept 10 minutes, so a refund stops the key within that time.
 */

const VERIFY_URL = "https://api.gumroad.com/v2/licenses/verify";
const CACHE_MS = 10 * 60_000;
const CACHE_MAX = 500;
const KEY_SHAPE = /^[0-9A-F]{8}(-[0-9A-F]{8}){3}$/;
const DAY_MS = 86_400_000;

export interface GumroadProduct {
  days: number;
  limit: number;
}

/** Gumroad didn't answer clearly: the visitor should try again, never get Pro or the free path by accident. */
export class CodeCheckUnavailableError extends Error {
  constructor(reason: string) {
    super(`Gumroad license check failed: ${reason}`);
    this.name = "CodeCheckUnavailableError";
  }
}

/** What a visitor reads when CodeCheckUnavailableError stops a request. */
export const CODE_CHECK_UNAVAILABLE = "We couldn't check your code just now. Try again in a minute.";

export function isGumroadKey(code: string): boolean {
  return KEY_SHAPE.test(code.trim().toUpperCase());
}

/** "productId:days:limit,..." (GUMROAD_PRO_PRODUCTS). Bad entries are skipped. */
export function parseGumroadProducts(raw: string | undefined): Map<string, GumroadProduct> {
  const products = new Map<string, GumroadProduct>();
  for (const entry of (raw ?? "").split(",")) {
    const [id, days, limit, ...rest] = entry.split(":").map((part) => part.trim());
    const d = Number(days);
    const l = Number(limit);
    if (id && Number.isInteger(d) && d > 0 && Number.isInteger(l) && l > 0 && rest.length === 0) {
      products.set(id, { days: d, limit: l });
    }
  }
  return products;
}

export interface GumroadCodeBookDeps {
  fetch: typeof fetch;
  products: Map<string, GumroadProduct>;
  now: () => number;
  timeoutMs: number;
}

interface Remembered {
  code: AccessCode | undefined;
  until: number;
}

export class GumroadCodeBook implements CodeBook {
  private readonly deps: GumroadCodeBookDeps;
  private readonly cache = new Map<string, Remembered>();

  constructor(deps: GumroadCodeBookDeps) {
    this.deps = deps;
  }

  async lookup(code: string): Promise<AccessCode | undefined> {
    const key = code.trim().toUpperCase();
    if (!isGumroadKey(key) || this.deps.products.size === 0) return undefined;
    const now = this.deps.now();
    const hit = this.cache.get(key);
    if (hit && hit.until > now) return hit.code;

    let found: AccessCode | undefined;
    for (const [productId, product] of this.deps.products) {
      found = await this.verify(productId, product, key);
      if (found) break;
    }
    if (this.cache.size >= CACHE_MAX) this.cache.clear();
    this.cache.set(key, { code: found, until: now + CACHE_MS });
    return found;
  }

  private async verify(productId: string, product: GumroadProduct, key: string): Promise<AccessCode | undefined> {
    let response: Response;
    try {
      response = await this.deps.fetch(VERIFY_URL, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ product_id: productId, license_key: key, increment_uses_count: "false" }).toString(),
        signal: AbortSignal.timeout(this.deps.timeoutMs),
      });
    } catch (error) {
      throw new CodeCheckUnavailableError(error instanceof Error ? error.name : "network");
    }
    // Gumroad answers 404 for a key it never sold for this product.
    if (response.status === 404) return undefined;
    if (!response.ok) throw new CodeCheckUnavailableError(`status ${response.status}`);
    const body: unknown = await response.json().catch(() => null);
    const purchase = (body as { success?: unknown; purchase?: Record<string, unknown> } | null)?.purchase;
    if ((body as { success?: unknown } | null)?.success !== true || !purchase) return undefined;
    if (purchase.refunded === true || purchase.disputed === true || purchase.chargebacked === true) return undefined;
    const sold = Date.parse(String(purchase.sale_timestamp));
    if (Number.isNaN(sold)) throw new CodeCheckUnavailableError("no sale date");
    const firstDay = Date.UTC(new Date(sold).getUTCFullYear(), new Date(sold).getUTCMonth(), new Date(sold).getUTCDate());
    const expiresOn = new Date(firstDay + (product.days - 1) * DAY_MS).toISOString().slice(0, 10);
    return { limit: product.limit, expiresOn };
  }
}
