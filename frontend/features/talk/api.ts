import { NETWORK_MESSAGE } from "@/features/redpen/api";
import type { SendResult } from "@/lib/talk/recorder";
import type { TalkErrorResponse, TalkResponse } from "@/lib/talk/schema";

/** Turns a recording into English text. Only a busy server or a lost connection is worth sending again. */
export async function transcribe(audio: Blob): Promise<SendResult> {
  try {
    const response = await fetch("/api/transcribe", {
      method: "POST",
      headers: { "content-type": audio.type },
      body: audio,
    });
    const body: unknown = await response.json();
    if (response.status === 200) return { ok: true, text: (body as TalkResponse).text };
    const { error, message } = body as TalkErrorResponse;
    return { ok: false, message, retry: error === "unavailable" };
  } catch {
    return { ok: false, message: NETWORK_MESSAGE, retry: true };
  }
}
