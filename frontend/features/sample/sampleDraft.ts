/** The made-up draft shown in the hero. A fixed illustration, not the output of the real check. */
export type SampleSegment =
  | { kind: "text"; text: string }
  | { kind: "mark"; text: string; note: string; style: "strike" | "circle" };

export const SAMPLE_TAG = "draft_v3_final_FINAL";
export const SAMPLE_STAMP = "Says nothing";

export const SAMPLE_SEGMENTS: readonly SampleSegment[] = [
  { kind: "mark", text: "I'm thrilled to announce", note: "who isn't?", style: "strike" },
  { kind: "text", text: " that my journey of growth continues. " },
  { kind: "mark", text: "In today's fast-paced world", note: "since when?", style: "strike" },
  { kind: "text", text: ", it's not about working harder, it's about " },
  { kind: "mark", text: "working smarter", note: "say HOW", style: "circle" },
  { kind: "text", text: ". Here are 5 lessons I learned. " },
  { kind: "mark", text: "Let that sink in.", note: "no.", style: "strike" },
];

export function sampleText(): string {
  return SAMPLE_SEGMENTS.map((s) => s.text).join("");
}
