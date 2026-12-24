import { isBusy } from "@/lib/llm/busy";
import { DailyLimitError, type CompletionRequest, type LlmClient } from "@/lib/llm/types";

/** With less time than this left, the second model could not answer anyway. */
const MIN_SECOND_MS = 1_000;

export interface SecondModelOptions {
  first: LlmClient;
  second: LlmClient;
  /** Time for one call, both models together, so a route's own time limits still hold. */
  timeoutMs: number;
  /** Clock in ms; replaced in tests. */
  now?: () => number;
}

/**
 * One call that asks `second` when `first` refuses because of load or a limit. Google counts its free limits per
 * model, so the second model still has room when the first has none. Any other failure is thrown at once.
 * Unlike BackupLlm it keeps no state: every call starts with the first model.
 */
export class SecondModelLlm implements LlmClient {
  private readonly options: SecondModelOptions;

  constructor(options: SecondModelOptions) {
    this.options = options;
  }

  async complete(request: CompletionRequest): Promise<string> {
    const { first, second, timeoutMs, now = Date.now } = this.options;
    const endsAt = now() + Math.min(timeoutMs, request.timeoutMs ?? timeoutMs);
    try {
      return await first.complete(request);
    } catch (refusal: unknown) {
      const left = endsAt - now();
      if (!(isBusy(refusal) || refusal instanceof DailyLimitError) || left < MIN_SECOND_MS) throw refusal;
      try {
        return await second.complete({ ...request, timeoutMs: left });
      } catch (error: unknown) {
        // "Try again tomorrow" would be wrong while the second model is only busy for a moment.
        throw refusal instanceof DailyLimitError && isBusy(error) ? error : refusal;
      }
    }
  }
}
