import { currentStage, type Stage } from "@/lib/config/stage";
import { FallbackQuotaStore } from "@/lib/quota/fallbackStore";
import { QuotaKeys, type QuotaScope } from "@/lib/quota/keys";
import { UpstashQuotaStore } from "@/lib/quota/upstashStore";
import { MemoryQuotaStore, QuotaGuard, type QuotaPolicy, type QuotaStore } from "@/lib/studio/quota";

// A route waits for this twice at most (reserve, give back). Its model timeout leaves room for both (spec 009 ADR-005).
const STORE_TIMEOUT_MS = 1_000;

// On Netlify a changed setting only takes effect after a new build, and a build needs a changed file in frontend/.
const SETTINGS = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "QUOTA_NAMESPACE", "QUOTA_HASH_SECRET"] as const;

export interface QuotaBackend {
  store: QuotaStore;
  keys: (scope: QuotaScope) => QuotaKeys;
}

export interface QuotaBackendDeps {
  /** Staging counts under `<namespace>-staging`, so testing never spends a real visitor's allowance. */
  stage: Stage;
  fetch: typeof fetch;
  log: (line: string) => void;
}

/** Upstash when every setting is there; otherwise memory, per server and gone on a restart. */
export function createQuotaBackend(env: Readonly<Record<string, string | undefined>>, { stage, fetch, log }: QuotaBackendDeps): QuotaBackend {
  const [url = "", token = "", baseNamespace = "", secret = ""] = SETTINGS.map((name) => env[name]?.trim());
  const namespace = stage === "production" ? baseNamespace : `${baseNamespace}-staging`;
  const memory = new MemoryQuotaStore();
  const keys = (scope: QuotaScope): QuotaKeys => new QuotaKeys({ namespace, scope, secret });

  const missing = SETTINGS.filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    if (missing.length < SETTINGS.length) log(`[quota] counting in memory. Not set: ${missing.join(", ")}`);
    return { store: memory, keys };
  }
  const upstash = new UpstashQuotaStore({ url, token, timeoutMs: STORE_TIMEOUT_MS, fetch });
  return { store: new FallbackQuotaStore(upstash, memory, log), keys };
}

// On globalThis because Next can load this module once per route, and a fix and a brief must draw on one allowance
// (spec 004 ADR-004), also while counting in memory.
const shared = globalThis as typeof globalThis & { plainspokeQuota?: QuotaBackend };

export function createQuotaGuard(scope: QuotaScope, policy: QuotaPolicy): QuotaGuard {
  shared.plainspokeQuota ??= createQuotaBackend(process.env, {
    stage: currentStage(),
    fetch: (input, init) => fetch(input, init),
    log: (line) => console.error(line),
  });
  const { store, keys } = shared.plainspokeQuota;
  return new QuotaGuard(store, policy, keys(scope));
}
