import type { FixRewriteResponse } from "@/lib/fix/schema";
import type { SourceRef } from "@/lib/sources/attribute";
import { openSources } from "@/lib/sources/openLines";
import { takeOut } from "@/lib/sources/takeOut";
import { contentWords, numberKey, numbersIn, sentencePieces, splitSentences } from "@/lib/sources/text";

/**
 * The finished post as the lines on the sheet, and the cards their threads lead to (spec 038, canvas row 15). Pure:
 * the screen only draws what this returns.
 */
export interface PostLine {
  text: string;
  /** Where the line came from. Empty for a linking line, a flagged one, and one the author wrote or changed. */
  sources: SourceRef[];
  /** No source for the line, or for a number or name in it: Post stays off until it is cut or reworded. */
  flagged: boolean;
  /** The flagged numbers and names in the line, as `openSources` lists them. */
  items: string[];
}

function sameSources(a: readonly SourceRef[], b: readonly SourceRef[]): boolean {
  const key = (refs: readonly SourceRef[]): string => refs.map(refKey).sort().join();
  return key(a) === key(b);
}

function refKey(ref: SourceRef): string {
  return ref.kind === "post" ? "post" : `${ref.kind}:${ref.index}`;
}

/** Some line is flagged exactly when `openSources` finds something, so the sheet and the Post button never disagree. */
export function postLines(text: string, result: Pick<FixRewriteResponse, "unsupported" | "sentences">): PostLine[] {
  const open = openSources(text, result);
  const written = new Map(result.sentences.map((sentence) => [sentence.text, sentence]));
  const lines: PostLine[] = [];
  let gapBefore = "\n";
  for (const piece of sentencePieces(text)) {
    const sentence = piece.sentence.trim();
    if (sentence === "") {
      gapBefore += piece.gap;
      continue;
    }
    const items = open.items.filter((item) => takeOut(piece.sentence, item) !== piece.sentence);
    const flagged = items.length > 0 || open.lines.includes(sentence);
    const traced = written.get(sentence);
    const sources = !flagged && traced?.status === "sourced" ? traced.sources : [];
    const before = lines[lines.length - 1];
    // Neighbours in one paragraph from the same place read as one line with one thread.
    if (before && sources.length > 0 && !gapBefore.includes("\n") && sameSources(before.sources, sources)) {
      before.text += gapBefore + sentence;
    } else {
      lines.push({ text: sentence, sources, flagged, items });
    }
    gapBefore = piece.gap;
  }
  return lines;
}

/** What the person gave us for this post. Lists are in request order, which is what a `SourceRef` index points into. */
export interface GivenWords {
  draft: string;
  answers: readonly { ask: string; answer: string }[];
  facts: readonly { text: string; question: string }[];
}

export interface SourceCard {
  key: string;
  kind: SourceRef["kind"];
  /** The person's own words; null when this tab no longer has them. */
  said: string | null;
  /** The question they were answering; null for the draft. */
  asked: string | null;
  /** Indexes into the lines whose threads reach this card, in order. */
  lines: number[];
}

/** The draft sentences closest to each sentence of the line, as numbers in draft order. */
function draftMatches(line: string, draft: readonly string[], stopwords: ReadonlySet<string>): number[] {
  const details = (text: string): Set<string> => new Set([...contentWords(text, stopwords), ...numbersIn(text).map(numberKey)]);
  const offered = draft.map(details);
  const found = new Set<number>();
  for (const sentence of splitSentences(line)) {
    const wanted = [...details(sentence)];
    const scores = offered.map((words) => wanted.filter((word) => words.has(word)).length);
    const best = Math.max(0, ...scores);
    if (best > 0) found.add(scores.indexOf(best));
  }
  return [...found].sort((a, b) => a - b);
}

/**
 * One card for each thing the person said, in the order the post first uses them. The draft gets one card per passage
 * used, not one for the whole draft: a thread must end at the words its line came from.
 */
export function sourceCards(lines: readonly PostLine[], given: GivenWords, stopwords: ReadonlySet<string>): SourceCard[] {
  const draft = splitSentences(given.draft);
  const cards = new Map<string, SourceCard>();
  lines.forEach((line, index) => {
    for (const ref of line.sources) {
      const card = cardFor(ref, line.text);
      const known = cards.get(card.key);
      if (known) known.lines.push(index);
      else cards.set(card.key, { ...card, lines: [index] });
    }
  });
  return [...cards.values()];

  function cardFor(ref: SourceRef, line: string): Omit<SourceCard, "lines"> {
    if (ref.kind === "post") {
      const matches = draftMatches(line, draft, stopwords);
      const said = matches.map((match) => draft[match]).join(" ");
      return { key: `post:${matches.join("+")}`, kind: "post", said: said || null, asked: null };
    }
    if (ref.kind === "answer") {
      const answer = given.answers[ref.index];
      return { key: refKey(ref), kind: "answer", said: answer?.answer.trim() || null, asked: answer?.ask ?? null };
    }
    const fact = given.facts[ref.index];
    return { key: refKey(ref), kind: "fact", said: fact?.text ?? null, asked: fact?.question ?? null };
  }
}
