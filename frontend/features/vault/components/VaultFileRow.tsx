"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { JOURNEY_LINK, JOURNEY_SMALL } from "@/features/layout/styles";
import { VaultLimitNotice } from "@/features/vault/components/VaultLimitNotice";
import { VAULT_COPY } from "@/features/vault/copy";
import type { VaultSaveCounts } from "@/features/vault/useFactVault";
import type { VaultFileProblem } from "@/lib/vault/file";

const copy = VAULT_COPY.file;

interface VaultFileRowProps {
  hasFacts: boolean;
  onExport(): void;
  onImport(file: File): Promise<VaultSaveCounts | VaultFileProblem>;
  /** The file added at least one fact. */
  onAdded(): void;
}

/** Download the facts, or load them back from a file. */
export function VaultFileRow({ hasFacts, onExport, onImport, onAdded }: VaultFileRowProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<string | null>(null);
  // Set only by an import that went over the free limit, so the notice never opens on arrival (US5).
  const [notKept, setNotKept] = useState(0);

  async function importChosen(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const result = await onImport(file);
    if (typeof result === "string") {
      setNote(copy.unreadable);
      setNotKept(0);
      return;
    }
    setNote(copy.imported(result.added, result.duplicates));
    setNotKept(result.notKept);
    if (result.added > 0) onAdded();
  }

  return (
    <div className="desk:max-w-[560px]">
      <div className="flex flex-wrap gap-x-6 desk:justify-end">
        {hasFacts && (
          <button type="button" onClick={onExport} className={JOURNEY_LINK}>
            {copy.export}
          </button>
        )}
        <button type="button" onClick={() => fileRef.current?.click()} className={JOURNEY_LINK}>
          {copy.import}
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
      <p aria-live="polite" className={`mt-2 empty:hidden desk:text-right ${JOURNEY_SMALL}`}>
        {note}
      </p>
      {notKept > 0 && <VaultLimitNotice notKept={notKept} from="import" />}
    </div>
  );
}
