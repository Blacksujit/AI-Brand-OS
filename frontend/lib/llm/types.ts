export interface CompletionAudio {
  mimeType: string;
  /** Base64. */
  data: string;
}

export interface CompletionRequest {
  system: string;
  user: string;
  /** Ask the provider for a JSON-only response. */
  json: boolean;
  temperature?: number;
  /** A recording the model listens to along with `user`. */
  audio?: CompletionAudio;
}

/** Provider-agnostic text completion. Swap implementations without touching callers. */
export interface LlmClient {
  complete(request: CompletionRequest): Promise<string>;
}

export class LlmError extends Error {
  readonly status?: number;
  readonly timedOut: boolean;

  constructor(message: string, status?: number, timedOut = false) {
    super(message);
    this.status = status;
    this.timedOut = timedOut;
    this.name = "LlmError";
  }
}
