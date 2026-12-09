export interface CompletionRequest {
  system: string;
  user: string;
  /** Ask the provider for a JSON-only response. */
  json: boolean;
  temperature?: number;
  /** Time left for this call, when shorter than the client's own limit. */
  timeoutMs?: number;
}

/** Provider-agnostic text completion. Swap implementations without touching callers. */
export interface LlmClient {
  complete(request: CompletionRequest): Promise<string>;
}

export class LlmError extends Error {
  readonly status?: number;
  /** The call ran out of time (no answer at all), as opposed to the provider refusing it. */
  readonly timedOut: boolean;

  constructor(message: string, status?: number, timedOut = false) {
    super(message);
    this.status = status;
    this.timedOut = timedOut;
    this.name = "LlmError";
  }
}

/** The provider's limit for the whole day is used up, so asking again within seconds can't work. */
export class DailyLimitError extends LlmError {
  constructor(message: string) {
    super(message, 429);
  }
}
