/**
 * The three ways to start with no draft (spec 039, "Start"), each with its own three questions.
 * Kept apart from code so wording can be tuned without touching logic. The post is written with the brief's prompt.
 */
import { composePromptVersion } from "@/lib/prompts/fix";
import { briefSystemPrompt } from "@/lib/prompts/brief";

/** Bump when the questions change, or anything in the brief's prompt they are sent with. */
export const START_PROMPT_VERSION = "start-1";

export function startPromptVersion(used: { voiced: boolean; withFacts: boolean }): string {
  return composePromptVersion(START_PROMPT_VERSION, used);
}

export const START_IDS = ["fixed", "finished", "learned"] as const;
export type StartId = (typeof START_IDS)[number];

export interface StartQuestion {
  /** Sent by the browser: don't reuse one for a different question. */
  id: string;
  /** 17 characters or fewer, so it stays one headline line on a 320px phone. Never ask for a client's name. */
  ask: string;
}

export const START_QUESTIONS: Readonly<Record<StartId, readonly StartQuestion[]>> = {
  fixed: [
    { id: "fixed-1", ask: "What was broken?" },
    { id: "fixed-2", ask: "What did you do?" },
    { id: "fixed-3", ask: "What changed?" },
  ],
  finished: [
    { id: "finished-1", ask: "What got done?" },
    { id: "finished-2", ask: "What did it take?" },
    { id: "finished-3", ask: "What changed?" },
  ],
  learned: [
    { id: "learned-1", ask: "What happened?" },
    { id: "learned-2", ask: "What did you try?" },
    { id: "learned-3", ask: "What's the lesson?" },
  ],
};

/** Two, because one line per question is enough here: a third paragraph would have to be made up. */
export const START_MIN_PARAGRAPHS = 2;
export const START_SYSTEM_PROMPT = briefSystemPrompt(START_MIN_PARAGRAPHS);
