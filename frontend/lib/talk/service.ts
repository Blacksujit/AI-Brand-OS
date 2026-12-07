/**
 * Decides whether a recording is transcribed (spec 006 plan, "API"). Never touches the fix quota: only a rewrite costs
 * a fix (AC7). Quota and transcriber are passed in, so every refusal is testable without a server.
 */
import { TALK_PROMPT_VERSION } from "@/lib/prompts/talk";
import type { QuotaGuard } from "@/lib/studio/quota";
import { TALK_MESSAGES } from "@/lib/talk/copy";
import { TALK_LIMITS, talkAudioType, type TalkErrorResponse, type TalkResponse } from "@/lib/talk/schema";
import type { Transcriber } from "@/lib/talk/transcriber";

export interface TalkDeps {
  /** Transcriptions per address per day; not the fix quota. */
  quota: QuotaGuard;
  /** Null when no model is configured. */
  transcriber: Transcriber | null;
  /** Told why the model failed; never given audio or text. */
  onModelError?: (reason: string) => void;
}

export interface TalkResult {
  status: number;
  body: TalkResponse | TalkErrorResponse;
}

function refuse(status: number, error: TalkErrorResponse["error"], message: string): TalkResult {
  return { status, body: { error, message } };
}

export class TalkService {
  private readonly deps: TalkDeps;

  constructor(deps: TalkDeps) {
    this.deps = deps;
  }

  async run(contentType: string | null, bytes: Uint8Array, ip: string, now: Date = new Date()): Promise<TalkResult> {
    const { quota, transcriber, onModelError } = this.deps;

    const mimeType = talkAudioType(contentType);
    if (!mimeType || bytes.length === 0) return refuse(400, "validation", TALK_MESSAGES.badAudio);
    if (bytes.length > TALK_LIMITS.audioMaxBytes) return refuse(400, "validation", TALK_MESSAGES.tooBig);

    const decision = await quota.check(ip, undefined, now);
    if (!decision.allowed) return refuse(429, "limit", TALK_MESSAGES.limit);
    if (!transcriber) return refuse(503, "unavailable", TALK_MESSAGES.offline);

    try {
      const text = await transcriber.transcribe({ mimeType, bytes });
      // Silence counts as well: it used the model just the same.
      await quota.charge(decision);
      if (text === null) return refuse(422, "not_heard", TALK_MESSAGES.notHeard);
      return { status: 200, body: { text, promptVersion: TALK_PROMPT_VERSION } };
    } catch (error: unknown) {
      onModelError?.(error instanceof Error ? error.message : "unknown");
      return refuse(503, "unavailable", TALK_MESSAGES.failed);
    }
  }
}
