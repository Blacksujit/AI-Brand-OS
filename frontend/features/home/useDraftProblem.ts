"use client";

import { useEffect, useState, type RefObject } from "react";
import { checkDraft, problemWhileTyping, type DraftProblem } from "@/features/home/draftCheck";

/** The first letters of any draft read as "the same thing over and over", so typing gets this long before we object. */
const REFUSE_AFTER_MS = 500;

interface DraftProblemState {
  problem: DraftProblem | null;
  /** Call on submit. False: the draft can't be marked, the reason now shows and the field has focus. */
  ready: () => boolean;
}

/** What is wrong with the draft in a box, for every screen that takes one (spec 038). */
export function useDraftProblem(post: string, inputRef: RefObject<HTMLTextAreaElement | null>): DraftProblemState {
  const [problem, setProblem] = useState<DraftProblem | null>(null);

  useEffect(() => {
    setProblem((shown) => problemWhileTyping(shown, post));
    const check = checkDraft(post);
    if (check.kind !== "refused") return;
    const timer = setTimeout(() => setProblem(check), REFUSE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [post]);

  function ready(): boolean {
    const check = checkDraft(post);
    if (check.kind === "ok") return true;
    setProblem(check);
    inputRef.current?.focus();
    return false;
  }

  return { problem, ready };
}
