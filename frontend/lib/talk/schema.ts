import { ROAST_LIMITS } from "@/lib/roast/schema";

/** The types a browser recorder makes that we accept, without their codecs part. */
export const TALK_AUDIO_TYPES = ["audio/webm", "audio/mp4"] as const;
export type TalkAudioType = (typeof TALK_AUDIO_TYPES)[number];

/** The backup for Groq. The flash-lite models were overloaded; this one has about 20 free calls a day (ADR-007). */
export const TALK_MODEL = "gemini-3.5-flash";

export const TALK_LIMITS = {
  /** Netlify takes about 4.5 MB of binary data per request. */
  audioMaxBytes: 3 * 1024 * 1024,
  /** The text lands in the post box, so it has the same limit. */
  textMax: ROAST_LIMITS.postMax,
  /** Per IP address. Enough for 3 posts with every answer spoken (ADR-004). */
  perDay: 20,
  /** For all Groq calls for one recording together. */
  groqMs: 9_000,
  /** For the one Gemini call when Groq failed. Both limits must fit in the route's 30 s. */
  geminiMs: 19_000,
} as const;

export interface TalkRecording {
  mimeType: TalkAudioType;
  bytes: Uint8Array;
}

export interface TalkResponse {
  text: string;
  promptVersion: string;
}

export interface TalkErrorResponse {
  error: "validation" | "limit" | "not_heard" | "unavailable";
  message: string;
}

/** The accepted type in a content-type header such as "audio/webm;codecs=opus", or null. */
export function talkAudioType(contentType: string | null): TalkAudioType | null {
  const type = contentType?.split(";")[0]?.trim().toLowerCase();
  return TALK_AUDIO_TYPES.find((accepted) => accepted === type) ?? null;
}
