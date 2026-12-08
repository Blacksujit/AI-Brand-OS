import { DailyLimitError, LlmError } from "@/lib/llm/types";

/**
 * How long to wait before asking a busy model again. A 429 is refused at once, so there is time for a longer wait;
 * a 503 can take the whole call timeout, and two calls plus the wait must fit in the route's maxDuration.
 */
const BUSY_WAIT_MS: ReadonlyMap<number | undefined, number> = new Map([
  [429, 5_000],
  [503, 1_500],
]);

export type Wait = (ms: number) => Promise<void>;

export const sleep: Wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The wait before one more try, or 0 when waiting can't help: no load problem, or the day's limit is used up. */
export function busyWaitMs(error: unknown): number {
  if (error instanceof DailyLimitError) return 0;
  return error instanceof LlmError ? (BUSY_WAIT_MS.get(error.status) ?? 0) : 0;
}

/** True when the provider refused the call because of load or its limit per minute. */
export function isBusy(error: unknown): boolean {
  return busyWaitMs(error) > 0;
}

/** Runs `call`, and once more after a wait when the model was busy. Any other failure is thrown at once. */
export async function retryWhenBusy<T>(call: () => Promise<T>, wait: Wait = sleep): Promise<T> {
  try {
    return await call();
  } catch (error: unknown) {
    const pause = busyWaitMs(error);
    if (pause === 0) throw error;
    await wait(pause);
    return call();
  }
}
