import type { Stage } from "@/lib/config/stage";

export interface WaitlistEntry {
  email: string;
  note: string | null;
  /** Campaign tag from `?ref=`. Left out, the table default `web` applies. */
  source?: string;
}

/** The port the route depends on. Adding the same email twice is not an error: both look the same to the visitor. */
export interface WaitlistStore {
  add(entry: WaitlistEntry): Promise<void>;
}

/** Its message is ours: Supabase's and fetch's can repeat the key or the address, and this gets logged. */
export class WaitlistStoreError extends Error {
  constructor(reason: string) {
    super(`Waitlist store: ${reason}`);
    this.name = "WaitlistStoreError";
  }
}

export interface SupabaseWaitlistOptions {
  /** https://<project>.supabase.co */
  url: string;
  /** Server only. Never a NEXT_PUBLIC value. */
  serviceKey: string;
  /** waitlist_signups in production; staging writes to its own copy so test rows never reach the real list. */
  table: string;
  timeoutMs: number;
  fetch: typeof fetch;
}

/** The table a stage writes to (supabase/migrations/20261213_waitlist.sql, 20261214_waitlist_staging.sql). */
export function waitlistTable(stage: Stage): string {
  return stage === "production" ? "waitlist_signups" : "waitlist_signups_staging";
}

/** Writes one row over Supabase's REST API. */
export class SupabaseWaitlistStore implements WaitlistStore {
  private readonly options: SupabaseWaitlistOptions;

  constructor(options: SupabaseWaitlistOptions) {
    this.options = options;
  }

  async add({ email, note, source }: WaitlistEntry): Promise<void> {
    const { url, serviceKey, table, timeoutMs, fetch } = this.options;
    let response: Response;
    try {
      response = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/${table}?on_conflict=email`, {
        method: "POST",
        headers: {
          apikey: serviceKey,
          authorization: `Bearer ${serviceKey}`,
          "content-type": "application/json",
          // A repeat email is skipped with the same 201, so the answer never says who is already on the list.
          prefer: "resolution=ignore-duplicates,return=minimal",
        },
        body: JSON.stringify(source ? { email, note, source } : { email, note }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error: unknown) {
      throw new WaitlistStoreError(error instanceof Error && error.name === "TimeoutError" ? "timed out" : "unreachable");
    }
    if (!response.ok) throw new WaitlistStoreError(`rejected with status ${response.status}`);
  }
}

/** Null when the settings are missing: the route then says so instead of pretending to save (spec 017 R6). */
export function createWaitlistStore(
  env: Readonly<Record<string, string | undefined>>,
  stage: Stage,
  fetchImpl: typeof fetch = fetch,
): WaitlistStore | null {
  const url = env.SUPABASE_URL?.trim();
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return new SupabaseWaitlistStore({ url, serviceKey, table: waitlistTable(stage), timeoutMs: 4_000, fetch: fetchImpl });
}
