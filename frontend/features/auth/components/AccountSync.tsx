"use client";

import { useEffect, useState } from "react";
import { ACCOUNT_COPY as copy } from "@/features/auth/copy";
import { browserSyncDeps } from "@/features/sync/deps";
import { OUTLINE_BUTTON, SOLID_BUTTON } from "@/features/redpen/styles";
import { deleteEverything, SYNC_NOTE_KEY } from "@/lib/sync/client";
import { AFTER_SIGN_OUT_PATH } from "@/lib/auth/redirects";
import { parsePeople, PEOPLE_STORAGE_KEY } from "@/lib/people/people";

type Note = { at: number; ok: boolean } | null;

function readNote(): Note {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(SYNC_NOTE_KEY) ?? "null");
    if (typeof raw === "object" && raw !== null && typeof (raw as { at?: unknown }).at === "number") {
      return { at: (raw as { at: number }).at, ok: (raw as { ok?: unknown }).ok === true };
    }
  } catch {
    // Damaged note: show "not synced yet".
  }
  return null;
}

function personIds(): string[] {
  try {
    return parsePeople(JSON.parse(window.localStorage.getItem(PEOPLE_STORAGE_KEY) ?? "null"))?.people.map((person) => person.id) ?? [];
  } catch {
    return [];
  }
}

/** Sync status and "Delete everything". Deleting also signs out, or the next page load would upload the local data again. */
export function AccountSync() {
  const [note, setNote] = useState<Note>(null);
  const [loaded, setLoaded] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setNote(readNote());
    setLoaded(true);
  }, []);

  async function wipe(): Promise<void> {
    setBusy(true);
    setFailed(false);
    try {
      if (!(await deleteEverything(browserSyncDeps(), personIds()))) throw new Error("refused");
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      window.location.assign(AFTER_SIGN_OUT_PATH);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 max-w-[52ch]">
      {loaded && (
        <p className="text-muted-foreground" role="status">
          {note ? `${copy.lastSynced} ${new Date(note.at).toLocaleString()}.${note.ok ? "" : ` ${copy.lastFailed}`}` : copy.neverSynced}
        </p>
      )}
      <h2 className="mt-8 text-lg font-bold text-foreground">{copy.deleteTitle}</h2>
      <p className="mt-2 text-muted-foreground">{copy.deleteBody}</p>
      {confirming ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className={SOLID_BUTTON} disabled={busy} onClick={() => void wipe()}>
            {copy.deleteConfirm}
          </button>
          <button type="button" className={OUTLINE_BUTTON} disabled={busy} onClick={() => setConfirming(false)}>
            {copy.deleteCancel}
          </button>
        </div>
      ) : (
        <button type="button" className={`${OUTLINE_BUTTON} mt-4`} onClick={() => setConfirming(true)}>
          {copy.deleteButton}
        </button>
      )}
      {failed && (
        <p className="mt-3 text-sm text-foreground" role="alert">
          {copy.deleteFailed}
        </p>
      )}
    </div>
  );
}
