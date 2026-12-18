"use client";

import { useId, useState, type FormEvent } from "react";
import { DEFAULT_PERSON_ID, PEOPLE_LIMITS } from "@/lib/people/people";
import { LINE_INPUT, OUTLINE_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { PEOPLE_COPY } from "@/features/people/copy";
import type { PeopleState } from "@/features/people/usePeople";

interface PeopleBarProps {
  people: PeopleState;
  /** Adding people is for access-code holders; anyone who already has people can still switch and remove. */
  canAdd: boolean;
}

/** "Writing for: <person>" above the flow (spec 033). Hidden for an author on their own with no code. */
export function PeopleBar({ people, canAdd }: PeopleBarProps) {
  const selectId = useId();
  const nameId = useId();
  const [mode, setMode] = useState<"idle" | "adding" | "removing">("idle");
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const { active } = people;

  if (!people.loaded || (!canAdd && people.people.length < 2)) return null;

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const result = people.add(name);
    if (result === null) return;
    const message = PEOPLE_COPY.problems[result];
    setProblem(typeof message === "function" ? message(result === "full" ? PEOPLE_LIMITS.people : PEOPLE_LIMITS.nameMax) : message);
  }

  return (
    <div className="border-b border-[var(--hairline)] pb-4 text-sm text-foreground">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <label htmlFor={selectId} className="font-bold">
          {PEOPLE_COPY.label}
        </label>
        <select
          id={selectId}
          value={active.id}
          onChange={(event) => people.switchTo(event.target.value)}
          className="min-h-[44px] rounded-[4px] border border-foreground bg-transparent px-3 py-2 text-foreground sm:min-h-[36px]"
        >
          {people.people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </select>
        {mode === "idle" && canAdd && (
          <button type="button" className={TEXT_BUTTON} onClick={() => setMode("adding")}>
            {PEOPLE_COPY.add}
          </button>
        )}
        {mode === "idle" && active.id !== DEFAULT_PERSON_ID && (
          <button type="button" className={TEXT_BUTTON} onClick={() => setMode("removing")}>
            {PEOPLE_COPY.remove(active.name)}
          </button>
        )}
      </div>
      <p className="mt-1 text-muted-foreground">{PEOPLE_COPY.hint}</p>

      {mode === "adding" && (
        <form onSubmit={submit} className="mt-3 flex max-w-md flex-wrap items-end gap-3" noValidate>
          <div className="min-w-[12rem] flex-1">
            <label htmlFor={nameId} className="font-bold">
              {PEOPLE_COPY.nameLabel}
            </label>
            <input
              id={nameId}
              value={name}
              maxLength={PEOPLE_LIMITS.nameMax + 20}
              autoComplete="off"
              autoFocus
              placeholder={PEOPLE_COPY.namePlaceholder}
              onChange={(event) => {
                setName(event.target.value);
                setProblem(null);
              }}
              aria-invalid={problem !== null}
              aria-describedby={problem ? `${nameId}-problem` : undefined}
              className={LINE_INPUT}
            />
          </div>
          <button type="submit" className={OUTLINE_BUTTON}>
            {PEOPLE_COPY.addButton}
          </button>
          <button
            type="button"
            className={TEXT_BUTTON}
            onClick={() => {
              setMode("idle");
              setName("");
              setProblem(null);
            }}
          >
            {PEOPLE_COPY.cancel}
          </button>
          {problem && (
            <p id={`${nameId}-problem`} role="alert" className="w-full text-foreground">
              {problem}
            </p>
          )}
        </form>
      )}

      {mode === "removing" && (
        <div role="alertdialog" aria-label={PEOPLE_COPY.remove(active.name)} className="mt-3 flex flex-wrap items-center gap-3">
          <p className="w-full">{PEOPLE_COPY.confirmRemove(active.name)}</p>
          <button type="button" className={OUTLINE_BUTTON} onClick={() => people.remove(active.id)}>
            {PEOPLE_COPY.confirmButton}
          </button>
          <button type="button" className={TEXT_BUTTON} onClick={() => setMode("idle")}>
            {PEOPLE_COPY.cancel}
          </button>
        </div>
      )}
    </div>
  );
}
