import { classifyPost } from "@/lib/gate/classify";
import { DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS } from "@/lib/gate/defaults";
import { markablePhrases, markupSegments, withoutHashtags } from "@/lib/roast/markup";
import { slopReport } from "@/lib/roast/score";

/** What the waitlist demo tells a visitor about a pasted draft. No score, no model call. */
export type QuickCheck =
  | { kind: "empty" }
  | { kind: "refused"; reason: string }
  | { kind: "not-english" }
  | { kind: "none" }
  | { kind: "marked"; count: number };

/** The phrases the demo marks: the scorer's phrases without hashtags, which flag good posts too. */
export function quickPhrases(text: string): string[] {
  return withoutHashtags(markablePhrases(slopReport(text.trim()).signals));
}

/** Same gate as /api/roast, then the rule-based marks. Pure, so the page and the tests share it. */
export function quickCheck(text: string): QuickCheck {
  const post = text.trim();
  if (!post) return { kind: "empty" };
  const verdict = classifyPost(post, DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS);
  if (verdict.kind === "refused") return { kind: "refused", reason: verdict.reason };
  if (verdict.kind === "not-english") return { kind: "not-english" };
  const count = markupSegments(text, quickPhrases(text)).filter((segment) => segment.marked).length;
  return count === 0 ? { kind: "none" } : { kind: "marked", count };
}
