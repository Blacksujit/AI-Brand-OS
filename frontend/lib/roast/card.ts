/**
 * Signed share-card tokens. The payload holds only the score and the roast headline, never the post.
 * Signing stops anyone from putting arbitrary text on our domain's share page and OG image.
 * Format: base64url(JSON payload) + "." + base64url(HMAC-SHA256(payload part)).
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export interface CardPayload {
  /** Slop score, 0–100. */
  s: number;
  /** Roast headline. */
  h: string;
}

const HEADLINE_MAX = 90;
const TOKEN_MAX = 600;

function toBase64Url(value: Buffer | string): string {
  return Buffer.from(value).toString("base64url");
}

export class CardSigner {
  private readonly secret: string;

  constructor(secret: string) {
    if (secret.length < 16) throw new Error("CardSigner secret must be at least 16 characters");
    this.secret = secret;
  }

  private mac(data: string): string {
    return toBase64Url(createHmac("sha256", this.secret).update(data).digest());
  }

  sign(payload: CardPayload): string {
    const clean: CardPayload = {
      s: Math.max(0, Math.min(100, Math.round(payload.s))),
      h: payload.h.slice(0, HEADLINE_MAX),
    };
    const data = toBase64Url(JSON.stringify(clean));
    return `${data}.${this.mac(data)}`;
  }

  /** Returns the payload when the token is authentic and well-formed, otherwise null. */
  verify(token: string | null | undefined): CardPayload | null {
    if (!token || token.length > TOKEN_MAX) return null;
    const [data, signature, extra] = token.split(".");
    if (!data || !signature || extra !== undefined) return null;
    const expected = Buffer.from(this.mac(data));
    const given = Buffer.from(signature);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    try {
      const parsed: unknown = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
      if (typeof parsed !== "object" || parsed === null) return null;
      const { s, h } = parsed as Record<string, unknown>;
      if (typeof s !== "number" || !Number.isFinite(s) || s < 0 || s > 100) return null;
      if (typeof h !== "string" || h.length === 0 || h.length > HEADLINE_MAX) return null;
      return { s, h };
    } catch {
      return null;
    }
  }
}
