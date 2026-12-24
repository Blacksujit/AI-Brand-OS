"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { JOURNEY_LINK, JOURNEY_SMALL } from "@/features/layout/styles";
import { FactField } from "@/features/vault/components/FactField";
import { VAULT_COPY } from "@/features/vault/copy";
import { useUnsavedFact } from "@/features/vault/useUnsavedFact";
import { VAULT_LIMITS, type EditFactProblem, type Fact } from "@/lib/vault/vault";

const copy = VAULT_COPY.sheet;

function problemText(problem: EditFactProblem): string {
  return problem === "tooLong" ? copy.problems.tooLong(VAULT_LIMITS.textMax) : copy.problems[problem];
}

/** Longer facts are written smaller on a desk, so one doesn't stretch its whole row. */
const SHORT = 90;

interface FactItemProps {
  fact: Fact;
  /** Saves new text; returns why it was refused, or null. */
  onEdit(id: string, text: string): EditFactProblem | null;
  onRemove(id: string): void;
}

type Mode = "shown" | "editing" | "removing";

/** One saved fact with the question it answered. A refused edit keeps the old text; removing can't be undone, so it asks once more. */
export function FactItem({ fact, onEdit, onRemove }: FactItemProps) {
  const [kept, keep] = useUnsavedFact(fact.id);
  const [mode, setMode] = useState<Mode>(kept === "" ? "shown" : "editing");
  const [draft, setDraft] = useState(kept);
  const [problem, setProblem] = useState<EditFactProblem | null>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const removeRef = useRef<HTMLButtonElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const before = useRef<Mode>("shown");

  // The pressed button goes away each time, so a keyboard's place moves to its replacement.
  useEffect(() => {
    if (mode === "removing") keepRef.current?.focus();
    if (mode === "shown" && before.current === "editing") editRef.current?.focus();
    if (mode === "shown" && before.current === "removing") removeRef.current?.focus();
    before.current = mode;
  }, [mode]);

  function startEditing(): void {
    setDraft(fact.text);
    setProblem(null);
    setMode("editing");
  }

  function stopEditing(): void {
    keep("");
    setMode("shown");
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const refused = onEdit(fact.id, draft);
    setProblem(refused);
    if (!refused) stopEditing();
  }

  if (mode === "editing") {
    return (
      <form onSubmit={submit} noValidate>
        <FactField
          id={`fact-edit-${fact.id}`}
          label={copy.editLabel(fact.question)}
          value={draft}
          onChange={(text) => {
            setDraft(text);
            keep(text === fact.text ? "" : text);
            setProblem(null);
          }}
          problem={problem && problemText(problem)}
          autoFocus
          onEscape={stopEditing}
        />
        <div className="mt-2 flex gap-6">
          <button type="submit" className={`${JOURNEY_LINK} font-bold`}>
            {copy.save}
          </button>
          <button type="button" onClick={stopEditing} className={JOURNEY_LINK}>
            {copy.cancel}
          </button>
        </div>
      </form>
    );
  }

  return (
    <>
      <p className={`break-words text-lg font-bold leading-6 text-foreground desk:font-hand desk:font-normal ${fact.text.length > SHORT ? "desk:text-2xl desk:leading-8" : "desk:text-[32px] desk:leading-10"}`}>{fact.text}</p>
      <p className={`mt-1 break-words desk:mt-auto desk:pt-4 ${JOURNEY_SMALL}`}>{fact.question}</p>
      {mode === "removing" ? (
        <div className="mt-2 flex gap-6">
          <button type="button" onClick={() => onRemove(fact.id)} className={`${JOURNEY_LINK} font-bold`}>
            {VAULT_COPY.page.confirmRemove}
          </button>
          <button ref={keepRef} type="button" onClick={() => setMode("shown")} className={JOURNEY_LINK}>
            {VAULT_COPY.page.keep}
          </button>
        </div>
      ) : (
        <div className="mt-2 flex gap-6">
          <button ref={editRef} type="button" onClick={startEditing} aria-label={copy.editButtonLabel(fact.text)} className={JOURNEY_LINK}>
            {copy.edit}
          </button>
          <button ref={removeRef} type="button" onClick={() => setMode("removing")} aria-label={copy.deleteButtonLabel(fact.text)} className={JOURNEY_LINK}>
            {copy.delete}
          </button>
        </div>
      )}
    </>
  );
}
