/**
 * Prompts and copy for "Fix it": interview questions, then a rewrite that uses only the author's facts.
 * Kept apart from code so tone can be tuned without touching logic. Spec: docs/mvp/03_FIX_IT_SPEC.md.
 */
import type { FallbackQuestionCopy } from "@/lib/fix/core";
import type { FixAnswer } from "@/lib/fix/schema";
import { buildRewriteOutputSpec, type ExtraChannel } from "@/lib/prompts/channels";
import { buildFactsSection, VAULT_PROMPT_VERSION } from "@/lib/prompts/vault";
import { buildVoiceSection, VOICE_PROMPT_VERSION, voiceRetryNote } from "@/lib/prompts/voice";
import type { RewriteFact } from "@/lib/vault/vault";
import type { RewriteVoice } from "@/lib/voice/fingerprint";

export const FIX_PROMPT_VERSION = "fix-4";

/** A prompt's version plus the shared sections it was sent with: base[+voice-n][+vault-n]. */
export function composePromptVersion(base: string, { voiced, withFacts }: { voiced: boolean; withFacts: boolean }): string {
  return [base, ...(voiced ? [VOICE_PROMPT_VERSION] : []), ...(withFacts ? [VAULT_PROMPT_VERSION] : [])].join("+");
}

/** Echoed in rewrite responses so output can be traced to the prompts that made it. */
export function rewritePromptVersion(used: { voiced: boolean; withFacts: boolean }): string {
  return composePromptVersion(FIX_PROMPT_VERSION, used);
}

export const FIX_QUESTIONS_SYSTEM_PROMPT = `You are a ghostwriter interviewing the author of a social post before you rewrite it.

The post reads generic. Generic posts get buried because they lack the concrete detail only the author knows: the number, the thing that broke, the person it helped, what they tried first.

Ask 2 or 3 short questions that pull out exactly those details. Rules:
- Each question targets ONE vague phrase. Put that phrase in "quote", copied EXACTLY from the post (same words, 2 to 8 words).
- "ask" is one plain question, max 120 characters, answerable in one line. Ask for a number, a concrete example, a before/after, or who it was for.
- Never ask about feelings ("how did it feel"), never ask yes/no questions, never ask for hashtags or emojis.
- Never ask for the name of a client, customer, company or person: authors are told to leave out anything confidential. Ask what kind instead (their industry, size or city).
- Start with the phrase that hides the most important missing detail.

Return JSON only:
{"questions":[{"quote":"...","ask":"..."}]}`;

export function buildFixQuestionsUserPrompt(post: string, detectedSignals: readonly string[]): string {
  const signals = detectedSignals.length > 0 ? detectedSignals.join(", ") : "none";
  return `## Detector signals\n${signals}\n\n## The post\n${post}\n\nAsk your questions now.`;
}

/** Two, because a third paragraph with only two facts to tell gets filled with a saying. The brief asks for three. */
export const REWRITE_MIN_PARAGRAPHS = 2;

export const FIX_REWRITE_SYSTEM_PROMPT = `You rewrite a social post so it reads like the author wrote it on a good day: specific, plain, and human.

You get the original post and the author's answers to interview questions. Rules:
- Use ONLY facts from the original post or the answers. Never invent numbers, names, results, customers, dates, quotes, or how the work was done (no "we rebuilt the backend" unless the author said it). If a detail is missing, leave it out. Write numbers the way the author did.
- Never invent reasons, motives, feelings or backstory. Don't write why the author built it, what inspired it, how they felt or what they hope for unless the post or an answer says so. "We built it to make our own releases simpler" is invented unless the author wrote that. The same goes for a moment or degree they didn't give ("overnight", "barely").
- Never add a call to action, question or sign-off the original didn't have.
- Translate the fluff, don't delete the post. Every real claim in the original (what was made, for whom, what it does, what changed, what the reader should do) stays, said plainly. "Our game-changing platform unlocks value" becomes what the platform is, in the author's own terms.
- Leave out sayings. A general line that would fit under anyone's post ("change is the only constant", "believe in yourself", "the impact has been huge") is not a claim, even when it is the author's opening or closing line. Don't reword it, and don't add one of your own. What stays: what happened, an opinion the author backs with a reason or with what happened to them, a real feeling tied to an event, thanks to a person, and advice specific enough to act on.
- Keep the topic, the thing being announced or taught, and any call to action or link. A reader who never saw the original must still know what this post is about.
- Lead with the most concrete detail from the answers, not with an announcement.
- Every sentence must be correct English on its own. Answers are notes, not sentences: build each one into a full sentence instead of dropping it into a slot where it doesn't fit ("We cut a furniture supplier down from a long form" is wrong; "For a furniture supplier, we cut a long form down" is right).
- Length: roughly the original's without its sayings, in short paragraphs, at least ${REWRITE_MIN_PARAGRAPHS}, separated by a blank line (write "\\n\\n" between paragraphs inside the JSON string). When the facts are thin, write a short complete post (what it is, the concrete detail, what it changes for the reader in the author's words, and their ask if they had one), never a single sentence. Two facts make two paragraphs. Then give the author's ask in full if they had one (every step and the link), and stop. Make it shorter rather than padding it with invented reasons or sayings.
- Keep the author's language, stance and person (I/we).
- Remove stock phrases even when they are the author's closer (thrilled to announce, game-changer, excited to share, let that sink in, journey, unlock, leverage, synergy, in today's fast-paced world), emoji bullet lists, hashtag piles and em dashes.
- Vary sentence length. Short paragraphs. No headline in bold, no "Here's the thing", no closing question bait like "Thoughts?" unless the author used one.
- Plain text only, no markdown.

"post" is the main version, written for LinkedIn. The user message says which JSON keys to return.`;

/** What was wrong with the previous draft; empty on the first attempt. */
export interface RewriteProblems {
  /** Numbers the author never gave. */
  numbers: readonly string[];
  /** Names of people or companies the author never mentioned. */
  names: readonly string[];
  /** Paragraph count of the main post when it was below the minimum, and that minimum. */
  paragraphs?: { count: number; min: number };
  /** Watched wording (causes, moments, degrees) the author never used; only the brief watches for it. */
  added?: readonly string[];
  /** Generic score of the draft vs the author's own baseline, when it read more generic than they write. */
  voice?: { after: number; baseline: number };
}

export const NO_REWRITE_PROBLEMS: RewriteProblems = { numbers: [], names: [] };

/** What to fix in the last draft, as a prompt section; empty on the first attempt. Also sent by the brief. */
export function retryNotes(problems: RewriteProblems): string {
  const notes: string[] = [];
  if (problems.numbers.length > 0) {
    notes.push(`- It used numbers the author never gave: ${problems.numbers.join(", ")}. Remove them or use only the author's numbers.`);
  }
  if (problems.names.length > 0) {
    notes.push(
      `- It named people or companies the author never mentioned: ${problems.names.join(", ")}. Remove them or use only names from the author's post, answers and facts.`,
    );
  }
  if (problems.paragraphs !== undefined) {
    notes.push(
      `- "post" had ${problems.paragraphs.count} paragraph(s). Write at least ${problems.paragraphs.min} short paragraphs separated by "\\n\\n", using only the author's facts.`,
    );
  }
  if (problems.added !== undefined) {
    notes.push(
      `- It added wording the author never used: ${problems.added.map((w) => `"${w}"`).join(", ")}. That puts in a cause, a moment or a degree they didn't give. Rewrite those sentences with only what they said.`,
    );
  }
  if (problems.voice) notes.push(voiceRetryNote(problems.voice.after, problems.voice.baseline));
  return notes.length > 0 ? `\n\n## Fix your last draft\n${notes.join("\n")}` : "";
}

export function buildFixRewriteUserPrompt(
  post: string,
  answers: readonly FixAnswer[],
  problems: RewriteProblems,
  channels: readonly ExtraChannel[],
  voice?: RewriteVoice,
  facts: readonly RewriteFact[] = [],
): string {
  const qa = answers
    .filter((a) => a.answer.length > 0)
    .map((a) => `- About "${a.quote}": ${a.ask}\n  Answer: ${a.answer}`)
    .join("\n");
  const factsSection = facts.length > 0 ? `\n\n${buildFactsSection(facts)}` : "";
  const retry = retryNotes(problems);
  const voiceSection = voice ? `\n\n${buildVoiceSection(voice)}` : "";
  return `## Original post\n${post}\n\n## The author's answers\n${qa}${factsSection}${voiceSection}${retry}\n\n## Output\n${buildRewriteOutputSpec(channels)}\n\nRewrite it now.`;
}

/** Deterministic questions used when the model is unavailable. */
export const FALLBACK_QUESTION_COPY: FallbackQuestionCopy = {
  cliche: "What actually happened here? One concrete detail only you would know.",
  numbers: "What's the one number that proves this? Before and after, if you have it.",
  generic: [
    "Who was this for, and what changed for them?",
    "What broke, or what did you try first that didn't work?",
  ],
};
