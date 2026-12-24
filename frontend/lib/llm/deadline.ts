import type { CompletionRequest, LlmClient } from "@/lib/llm/types";

/**
 * When the model must have answered, for a route with a maxDuration of 30 s: leaves 1.5 s to give back the fix.
 * Count from the start of the request, so a slow code check (Gumroad, up to 4 s a product) takes time from the model
 * instead of getting the function killed with the fix still reserved.
 */
export function modelDeadline(requestStartedAt: number): number {
  return requestStartedAt + 28_500;
}

/** Caps every call at the time left until `endsAt` (ms since epoch). */
export function withDeadline(llm: LlmClient, endsAt: number, now: () => number = Date.now): LlmClient {
  return {
    complete(request: CompletionRequest): Promise<string> {
      const left = Math.max(1, endsAt - now());
      return llm.complete({ ...request, timeoutMs: Math.min(left, request.timeoutMs ?? left) });
    },
  };
}
