import { VAULT_COPY } from "@/features/vault/copy";
import type { Fact } from "@/lib/vault/vault";

interface VaultSheetProps {
  /** Newest first. */
  facts: readonly Fact[];
}

/** "Your facts (N)": what the author has told us, each with the question it answered (spec 001 US1). */
export function VaultSheet({ facts }: VaultSheetProps) {
  return (
    <details className="max-w-3xl border border-foreground bg-[var(--paper-sheet)] p-6 sm:p-8">
      <summary className="cursor-pointer text-2xl font-extrabold text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pen-red)] focus-visible:ring-offset-2">
        {VAULT_COPY.sheet.title(facts.length)}
      </summary>
      <ul className="mt-6 space-y-4">
        {facts.map((fact) => (
          <li key={fact.id} className="break-words">
            <p className="text-foreground">{fact.text}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {VAULT_COPY.sheet.questionLabel} {fact.question}
            </p>
          </li>
        ))}
      </ul>
    </details>
  );
}
