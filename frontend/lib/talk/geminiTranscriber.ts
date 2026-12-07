import { extractJson, FixParseError } from "@/lib/fix/core";
import type { LlmClient } from "@/lib/llm/types";
import { TALK_PROMPT_VERSION, TALK_SYSTEM_PROMPT, TALK_USER_PROMPT } from "@/lib/prompts/talk";
import type { TalkRecording } from "@/lib/talk/schema";
import { toTranscript, type Transcriber, type Transcript } from "@/lib/talk/transcriber";

/** One call: the model listens and writes English. Throws LlmError or FixParseError. */
export class GeminiTranscriber implements Transcriber {
  private readonly llm: LlmClient;

  constructor(llm: LlmClient) {
    this.llm = llm;
  }

  async transcribe({ mimeType, bytes }: TalkRecording): Promise<Transcript | null> {
    const raw = await this.llm.complete({
      system: TALK_SYSTEM_PROMPT,
      user: TALK_USER_PROMPT,
      json: true,
      temperature: 0,
      audio: { mimeType, data: Buffer.from(bytes).toString("base64") },
    });
    const { heard, english } = extractJson(raw);
    if (typeof heard !== "boolean" || typeof english !== "string") throw new FixParseError("Transcript in the wrong shape");
    return heard ? toTranscript(english, TALK_PROMPT_VERSION) : null;
  }
}
