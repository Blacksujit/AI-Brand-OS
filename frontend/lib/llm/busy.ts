import { LlmError } from "@/lib/llm/types";

/**
 * How long to wait before asking a busy model again. A 429 is refused at once, so there is time for a longer wait;
 * a 503 can take the whole call timeout, and two 14 s calls plus the wait must fit in a 30 s route.
 */
const BUSY_WAIT_MS: ReadonlyMap<number | undefined, number> = new Map([
  [429, 5_000],
  [503, 1_500],
]);

export type Wait = (ms: number) => Promise<void>;

export const sleep: Wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The wait before one more try, or 0 when the failure had nothing to do with load. */
export function busyWaitMs(error: unknown): number {
  return error instanceof LlmError ? (BUSY_WAIT_MS.get(error.status) ?? 0) : 0;
}

/** True when the provider refused the call because of rate limits or load. */
export function isBusy(error: unknown): boolean {
  return busyWaitMs(error) > 0;
}
