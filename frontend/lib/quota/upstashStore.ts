import type { QuotaKey } from "@/lib/quota/keys";
import type { AddedUse, QuotaStore } from "@/lib/studio/quota";

export interface UpstashOptions {
  url: string;
  token: string;
  /** For each call, the answer's body included. */
  timeoutMs: number;
  fetch: typeof fetch;
}

/** Its message is one of our own: Upstash's and fetch's can repeat the key or the token, and this gets logged. */
export class UsageStoreError extends Error {
  constructor(reason: string) {
    super(`Usage store: ${reason}`);
    this.name = "UsageStoreError";
  }
}

type Command = readonly (string | number)[];

function numberIn(answer: unknown): number {
  const result = (answer as { result?: unknown } | null | undefined)?.result;
  if (typeof result !== "number") throw new UsageStoreError("unexpected answer");
  return result;
}

/** Counts in Upstash Redis over its REST API. Server-only: holds the token. */
export class UpstashQuotaStore implements QuotaStore {
  private readonly options: UpstashOptions;

  constructor(options: UpstashOptions) {
    this.options = options;
  }

  async add({ id, expiresAt }: QuotaKey): Promise<AddedUse> {
    const commands: Command[] = [["INCR", id]];
    if (expiresAt !== null) commands.push(["EXPIREAT", id, expiresAt]);
    const answer = await this.send("/multi-exec", commands);
    if (!Array.isArray(answer) || answer.length !== commands.length) throw new UsageStoreError("unexpected answer");
    const [count] = answer.map(numberIn) as [number];
    return {
      count,
      undo: async () => {
        numberIn(await this.send("/", ["DECR", id]));
      },
    };
  }

  async peek({ id }: QuotaKey): Promise<number> {
    const result = (await this.send("/", ["GET", id]) as { result?: unknown } | null)?.result;
    if (result === null) return 0;
    // Redis returns the counter as a string; anything but a whole number >= 0 means the key holds something else.
    if (typeof result !== "string" || !/^\d+$/.test(result)) throw new UsageStoreError("unexpected answer");
    return Number(result);
  }

  private async send(path: string, body: Command | Command[]): Promise<unknown> {
    const { url, token, timeoutMs, fetch: request } = this.options;
    const signal = AbortSignal.timeout(timeoutMs);
    let status: number;
    try {
      const response = await request(url.replace(/\/+$/, "") + path, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
        signal,
      });
      if (response.ok) return (await response.json()) as unknown;
      status = response.status;
    } catch {
      throw new UsageStoreError(signal.aborted ? "timed out" : "no usable answer");
    }
    throw new UsageStoreError(`HTTP ${status}`);
  }
}
