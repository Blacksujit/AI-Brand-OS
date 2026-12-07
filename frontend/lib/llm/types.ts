export interface CompletionRequest {
  system: string;
  user: string;
  /** Ask the provider for a JSON-only response. */
  json: boolean;
  temperature?: number;
}

/** Provider-agnostic text completion. Swap implementations without touching callers. */
export interface LlmClient {
  complete(request: CompletionRequest): Promise<string>;
}

export class LlmError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
    this.name = "LlmError";
  }
}
