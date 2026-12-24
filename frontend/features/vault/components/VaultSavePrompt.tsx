"use client";

import { useState } from "react";
import { VAULT_COPY } from "@/features/vault/copy";
import type { VaultSaveCounts } from "@/features/vault/useFactVault";
import { OUTLINE_BUTTON } from "@/features/redpen/styles";
import { VaultLimitNotice } from "@/features/vault/components/VaultLimitNotice";

interface VaultSavePromptProps {
  /** The rewrite result being offered for saving; once saved, the prompt shows the outcome for it. */
  savedFor: object;
  onSave(): VaultSaveCounts;
  storageRefused: boolean;
}

/** One tap after a rewrite keeps its answered questions as facts (spec 001 US1, FR-001). */
export function VaultSavePrompt({ savedFor, onSave, storageRefused }: VaultSavePromptProps) {
  const [saved, setSaved] = useState<{ for: object; counts: VaultSaveCounts } | null>(null);
  const counts = saved?.for === savedFor ? saved.counts : null;

  return (
    <div className="max-w-2xl border-l-4 border-foreground pl-4">
      {counts ? (
        <>
          {(counts.added > 0 || counts.notKept === 0) && (
            <p aria-live="polite" className="text-foreground">
              {counts.added > 0 ? VAULT_COPY.save.saved(counts.added) : VAULT_COPY.save.alreadySaved}
              {counts.added > 0 && storageRefused && (
                <span className="mt-1 block text-base text-muted-foreground">{VAULT_COPY.save.notStored}</span>
              )}
            </p>
          )}
          {counts.notKept > 0 && <VaultLimitNotice notKept={counts.notKept} from="save" />}
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-foreground">{VAULT_COPY.save.prompt}</p>
          <button type="button" onClick={() => setSaved({ for: savedFor, counts: onSave() })} className={OUTLINE_BUTTON}>
            {VAULT_COPY.save.button}
          </button>
        </div>
      )}
    </div>
  );
}
