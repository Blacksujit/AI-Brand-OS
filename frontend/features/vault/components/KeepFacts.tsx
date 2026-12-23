"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { VAULT_COPY } from "@/features/vault/copy";
import type { VaultSaveCounts } from "@/features/vault/useFactVault";
import { OUTLINE_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { VaultLimitNotice } from "@/features/vault/components/VaultLimitNotice";

interface KeepFactsProps {
  /** How many answers this post was written from. */
  count: number;
  onSave: () => VaultSaveCounts;
  storageRefused: boolean;
  /** Signed in, so there is a workspace to send them to. */
  hasDesk: boolean;
}

const copy = VAULT_COPY.keep;
const TITLE = "text-xl font-bold leading-snug text-foreground";

/** Keeps this post's answers as facts, under the finished post (spec 038, canvas row 15). */
export function KeepFacts({ count, onSave, storageRefused, hasDesk }: KeepFactsProps) {
  const [counts, setCounts] = useState<VaultSaveCounts | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const kept = counts !== null && (counts.added > 0 || counts.notKept === 0);
  // "You already kept these" speaks of all of them.
  const keptCount = counts?.added || count;
  const refused = counts !== null && counts.added > 0 && storageRefused;

  function save(): void {
    setCounts(onSave());
    // The button is about to go away; keep a keyboard's place on the page.
    boxRef.current?.focus({ preventScroll: true });
  }

  return (
    <div
      ref={boxRef}
      tabIndex={-1}
      className="mt-7 flex flex-col items-start gap-3.5 border-y border-[var(--hairline)] py-5 focus:outline-none sm:flex-row sm:items-center sm:justify-between sm:gap-8"
    >
      <div role="status">
        {counts === null && (
          <>
            <h2 className={TITLE}>{copy.title(count)}</h2>
            <p className="mt-1 text-balance text-muted-foreground">{copy.ready(count)}</p>
          </>
        )}
        {kept && (
          <>
            <h2 className={TITLE}>{counts.added > 0 ? copy.kept(counts.added) : copy.already(count)}</h2>
            <p className="mt-1 text-muted-foreground">
              {refused ? VAULT_COPY.save.notStored : hasDesk ? copy.onDesk(keptCount) : copy.ready(keptCount)}
            </p>
          </>
        )}
        {counts !== null && counts.notKept > 0 && <VaultLimitNotice notKept={counts.notKept} from="save" />}
      </div>
      {counts === null ? (
        <button type="button" onClick={save} className={`${OUTLINE_BUTTON} shrink-0`}>
          {copy.button(count)}
        </button>
      ) : (
        kept &&
        !refused &&
        hasDesk && (
          <Link href="/home" className={`${TEXT_BUTTON} shrink-0`}>
            {copy.workspace}
          </Link>
        )
      )}
    </div>
  );
}
