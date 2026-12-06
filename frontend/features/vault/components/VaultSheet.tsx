"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { VAULT_COPY } from "@/features/vault/copy";
import { OUTLINE_BUTTON, TEXT_LINK } from "@/features/redpen/ui";
import { VAULT_LIMITS, type EditFactProblem, type Fact } from "@/lib/vault/vault";
import type { VaultFileProblem } from "@/lib/vault/file";
import type { VaultSaveCounts } from "@/features/vault/useFactVault";
import { VaultLimitNotice } from "@/features/vault/components/VaultLimitNotice";

interface VaultSheetProps {
  /** Newest first. */
  facts: readonly Fact[];
  /** Saves new text; returns why it was refused, or null. */
  onEdit(id: string, text: string): EditFactProblem | null;
  onRemove(id: string): void;
  onExport(): void;
  onImport(file: File): Promise<VaultSaveCounts | VaultFileProblem>;
  storageRefused: boolean;
}

interface Editing {
  id: string;
  draft: string;
  problem: EditFactProblem | null;
}

function problemText(problem: EditFactProblem): string {
  const { problems } = VAULT_COPY.sheet;
  return problem === "tooLong" ? problems.tooLong(VAULT_LIMITS.textMax) : problems[problem];
}

/**
 * "Your facts (N)": what the author has told us, each with the question it answered. Each fact can
 * be edited in place or deleted (spec 001 US1, US3). A refused edit keeps the old text.
 */
export function VaultSheet({ facts, onEdit, onRemove, onExport, onImport, storageRefused }: VaultSheetProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileNote, setFileNote] = useState<string | null>(null);
  // Set only by an import that went over the free limit, so the notice never opens on arrival (US5).
  const [importNotKept, setImportNotKept] = useState(0);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [changed, setChanged] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!editing) return;
    const problem = onEdit(editing.id, editing.draft);
    if (problem) {
      setEditing({ ...editing, problem });
      return;
    }
    setEditing(null);
    setChanged(true);
  }

  function remove(id: string): void {
    if (editing?.id === id) setEditing(null);
    onRemove(id);
    setChanged(true);
  }

  async function importChosen(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const result = await onImport(file);
    if (typeof result === "string") {
      setFileNote(VAULT_COPY.file.unreadable);
      setImportNotKept(0);
      return;
    }
    setFileNote(VAULT_COPY.file.imported(result.added, result.duplicates));
    setImportNotKept(result.notKept);
    if (result.added > 0) setChanged(true);
  }

  return (
    <details className="max-w-3xl border border-foreground bg-[var(--paper-sheet)] p-6 sm:p-8">
      <summary className="cursor-pointer text-2xl font-extrabold text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pen-red)] focus-visible:ring-offset-2">
        {VAULT_COPY.sheet.title(facts.length)}
      </summary>
      {changed && storageRefused && (
        <p aria-live="polite" className="mt-4 text-sm text-muted-foreground">
          {VAULT_COPY.sheet.notStored}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
        {facts.length > 0 && (
          <button type="button" onClick={onExport} className={TEXT_LINK}>
            {VAULT_COPY.file.export}
          </button>
        )}
        <button type="button" onClick={() => fileRef.current?.click()} className={TEXT_LINK}>
          {VAULT_COPY.file.import}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          onChange={(event) => void importChosen(event)}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>
      {fileNote && (
        <p aria-live="polite" className="mt-2 text-sm text-foreground">
          {fileNote}
        </p>
      )}
      {importNotKept > 0 && <VaultLimitNotice notKept={importNotKept} from="import" />}
      <ul className="mt-6 space-y-5">
        {facts.map((fact) => {
          const isEditing = editing?.id === fact.id;
          const inputId = `fact-edit-${fact.id}`;
          const problemId = `fact-problem-${fact.id}`;
          return (
            <li key={fact.id} className="break-words">
              {isEditing ? (
                <form onSubmit={submit} className="space-y-2">
                  <label htmlFor={inputId} className="block text-sm text-muted-foreground">
                    {VAULT_COPY.sheet.editLabel(fact.question)}
                  </label>
                  <textarea
                    id={inputId}
                    autoFocus
                    rows={3}
                    maxLength={VAULT_LIMITS.textMax}
                    value={editing.draft}
                    onChange={(event) => setEditing({ ...editing, draft: event.target.value, problem: null })}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setEditing(null);
                    }}
                    aria-invalid={editing.problem !== null}
                    aria-describedby={editing.problem ? problemId : undefined}
                    className="block w-full resize-y border border-foreground bg-background px-3 py-2 text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pen-red)]"
                  />
                  {editing.problem && (
                    <p id={problemId} role="alert" className="text-sm text-[var(--pen-red)]">
                      {problemText(editing.problem)}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <button type="submit" className={OUTLINE_BUTTON}>
                      {VAULT_COPY.sheet.save}
                    </button>
                    <button type="button" onClick={() => setEditing(null)} className={TEXT_LINK}>
                      {VAULT_COPY.sheet.cancel}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <p className="text-foreground">{fact.text}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {VAULT_COPY.sheet.questionLabel} {fact.question}
                  </p>
                  <div className="mt-2 flex gap-4">
                    <button
                      type="button"
                      onClick={() => setEditing({ id: fact.id, draft: fact.text, problem: null })}
                      aria-label={VAULT_COPY.sheet.editButtonLabel(fact.text)}
                      className={TEXT_LINK}
                    >
                      {VAULT_COPY.sheet.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(fact.id)}
                      aria-label={VAULT_COPY.sheet.deleteButtonLabel(fact.text)}
                      className={TEXT_LINK}
                    >
                      {VAULT_COPY.sheet.delete}
                    </button>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
