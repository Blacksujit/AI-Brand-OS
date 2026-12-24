"use client";

import { useState } from "react";
import { FactItem } from "@/features/vault/components/FactItem";
import { VaultFileRow } from "@/features/vault/components/VaultFileRow";
import { VAULT_COPY } from "@/features/vault/copy";
import type { FactVaultState } from "@/features/vault/useFactVault";

/** "Your facts (N)" beside a finished post: the facts in a fold, with the same rows as the Facts page. */
export function VaultSheet({ vault }: { vault: FactVaultState }) {
  const { facts } = vault;
  const [changed, setChanged] = useState(false);
  return (
    <details className="max-w-[752px] border border-foreground bg-[var(--sheet)] p-6 desk:p-8">
      <summary className="min-h-[44px] cursor-pointer content-center text-2xl font-extrabold text-foreground">
        {VAULT_COPY.sheet.title(facts.length)}
      </summary>
      {changed && vault.storageRefused && (
        <p aria-live="polite" className="mt-4 text-base text-muted-foreground">
          {VAULT_COPY.sheet.notStored}
        </p>
      )}
      <div className="mt-4">
        <VaultFileRow hasFacts={facts.length > 0} onExport={vault.exportFile} onImport={vault.importFile} onAdded={() => setChanged(true)} />
      </div>
      <ul className="mt-6 space-y-6">
        {facts.map((fact) => (
          <li key={fact.id}>
            <FactItem
              fact={fact}
              onEdit={(id, text) => {
                const problem = vault.edit(id, text);
                if (!problem) setChanged(true);
                return problem;
              }}
              onRemove={(id) => {
                vault.remove(id);
                setChanged(true);
              }}
            />
          </li>
        ))}
      </ul>
    </details>
  );
}
