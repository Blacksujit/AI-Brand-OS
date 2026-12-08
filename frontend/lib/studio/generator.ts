import type { LlmClient } from "@/lib/llm/types";
import { LlmError } from "@/lib/llm/types";
import { buildStudioUserPrompt, STUDIO_SYSTEM_PROMPT } from "@/lib/prompts/studio";
import { generatedPostsSchema, POST_FORMATS, type GeneratedPost, type StudioRequest } from "@/lib/studio/schema";

/** Pulls the first JSON object out of model output, tolerating ```json fences. */
export function parseGeneratedPosts(raw: string): GeneratedPost[] {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) throw new LlmError("Model output had no JSON object");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    throw new LlmError("Model output was not valid JSON");
  }
  const result = generatedPostsSchema.safeParse(parsed);
  if (!result.success) throw new LlmError("Model output did not match the post schema");
  return [...result.data.posts].sort((a, b) => POST_FORMATS.indexOf(a.format) - POST_FORMATS.indexOf(b.format));
}

export class PostGenerator {
  private readonly llm: LlmClient;

  constructor(llm: LlmClient) {
    this.llm = llm;
  }

  async generate(input: Pick<StudioRequest, "pastPosts" | "shipped" | "why">): Promise<GeneratedPost[]> {
    const raw = await this.llm.complete({
      system: STUDIO_SYSTEM_PROMPT,
      user: buildStudioUserPrompt(input),
      json: true,
    });
    return parseGeneratedPosts(raw);
  }
}
