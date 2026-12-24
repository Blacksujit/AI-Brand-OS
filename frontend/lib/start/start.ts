/** Rules for a post that starts from a card instead of a draft (spec 039). Pure; used by the page and the server. */
import { wordsMissing } from "@/lib/brief/questions";
import type { FixAnswer, FixQuestion } from "@/lib/fix/schema";
import { START_IDS, START_QUESTIONS, type StartId } from "@/lib/prompts/start";

/** Fewer words than this in all the answers together leave nothing to write from but padding. */
export const START_MIN_WORDS = 10;

export function isStartId(value: unknown): value is StartId {
  return START_IDS.some((id) => id === value);
}

/** The card's questions in the flow's shape. No quote: there is no draft to point at. */
export function startQuestions(start: StartId): FixQuestion[] {
  return START_QUESTIONS[start].map((question) => ({ ...question, quote: "" }));
}

/** The answers with our own question texts, in asked order; one not sent is empty. The browser's wording is never used. */
export function startAnswers(start: StartId, sent: readonly { id: string; answer: string }[]): FixAnswer[] {
  return startQuestions(start).map((question) => ({
    ...question,
    answer: sent.find(({ id }) => id === question.id)?.answer ?? "",
  }));
}

/** How many more words the answers need together before a post can be written; 0 when there are enough. */
export function startWordsMissing(answers: readonly string[]): number {
  return wordsMissing(answers, START_MIN_WORDS);
}
