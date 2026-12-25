"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { JourneyLoading, JourneyScreen, JourneySection } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_ALERT, JOURNEY_LINK, JOURNEY_STACK, JOURNEY_TILE } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { loadAccessCode } from "@/features/offer/accessCode";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { FactField } from "@/features/vault/components/FactField";
import { FactItem } from "@/features/vault/components/FactItem";
import { VaultFileRow } from "@/features/vault/components/VaultFileRow";
import { VaultLimitNotice } from "@/features/vault/components/VaultLimitNotice";
import { VAULT_COPY } from "@/features/vault/copy";
import { useUnsavedFact } from "@/features/vault/useUnsavedFact";
import { useFactVault, type FactVaultState } from "@/features/vault/useFactVault";
import { NEW_FACT } from "@/lib/vault/unsaved";

const copy = VAULT_COPY.page;
const FORM_ID = "add-fact";

/** The Facts screen (spec 039). The facts live in this browser, so nothing shows before they are read. */
export function FactsScreen({ startAdding }: { startAdding: boolean }) {
  // Pro has no fact limit. The code is only readable in the browser.
  const [hasCode, setHasCode] = useState(false);
  useEffect(() => setHasCode(loadAccessCode() !== ""), []);
  const vault = useFactVault(hasCode);
  if (!vault.loaded) return <JourneyLoading />;
  return <FactList vault={vault} startAdding={startAdding} />;
}

/** What the last change did, said above the button. */
type Outcome = "none" | "saved" | "changed";

function FactList({ vault, startAdding }: { vault: FactVaultState; startAdding: boolean }) {
  const desk = useDesk();
  const { facts, storageRefused } = vault;
  const [kept, keep] = useUnsavedFact(NEW_FACT);
  const [open, setOpen] = useState(startAdding || kept !== "");
  const [text, setText] = useState(kept);
  const [problem, setProblem] = useState<string | null>(null);
  const [notKept, setNotKept] = useState(0);
  const [outcome, setOutcome] = useState<Outcome>("none");
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [toButton, setToButton] = useState(0);
  // With nothing saved there is nothing else to do here, so the form is the page. A desk has room to leave it open.
  const adding = desk || open || facts.length === 0;
  const canClose = !desk && facts.length > 0;

  // The control that was pressed is gone after a save, a cancel or a removal; keep a keyboard's place.
  useEffect(() => {
    if (toButton > 0) buttonRef.current?.focus({ preventScroll: true });
  }, [toButton]);

  function close(): void {
    setOpen(false);
    setText("");
    keep("");
    setProblem(null);
    setNotKept(0);
    setToButton((n) => n + 1);
  }

  function save(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setNotKept(0);
    if (text.trim() === "") {
      setProblem(copy.nothing);
      return;
    }
    const counts = vault.saveAnswers([{ ask: copy.ask, answer: text }]);
    if (counts.added > 0) {
      close();
      setOutcome("saved");
      return;
    }
    // Not saved: the words stay in the field.
    if (counts.duplicates > 0) setProblem(copy.already);
    setNotKept(counts.notKept);
  }

  const status =
    outcome === "none" ? null
    : storageRefused ? (outcome === "saved" ? VAULT_COPY.save.notStored : VAULT_COPY.sheet.notStored)
    : outcome === "saved" ? copy.saved
    : null;

  const dock = (
    <>
      {notKept > 0 && (
        <div className="mb-4">
          <VaultLimitNotice notKept={notKept} from="save" />
        </div>
      )}
      <div role="status">{status && <p className={`mb-4 ${JOURNEY_ALERT}`}>{status}</p>}</div>
      {adding && canClose && (
        <button type="button" onClick={close} className={`${JOURNEY_LINK} mb-2`}>
          {copy.cancel}
        </button>
      )}
      {/* Two keys: one button changing its type while pressed would also send the form. */}
      {adding ? (
        <button key="save" ref={buttonRef} type="submit" form={FORM_ID} className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}>
          {copy.save}
        </button>
      ) : (
        <button
          key="add"
          ref={buttonRef}
          type="button"
          onClick={() => {
            setOpen(true);
            setOutcome("none");
            window.scrollTo({ top: 0 });
          }}
          className={`${LARGE_SOLID_BUTTON} w-full`}
        >
          {copy.add}
        </button>
      )}
    </>
  );

  return (
    <JourneyScreen
      title={copy.title}
      perch={<p className="text-muted-foreground desk:mb-6 desk:w-96">{facts.length > 0 ? copy.note : copy.empty}</p>}
      dock={!desk && dock}
      tabs
    >
      <div className={`${JOURNEY_STACK} desk:grid desk:grid-cols-3 desk:gap-6`}>
        {adding && (
          <form id={FORM_ID} onSubmit={save} noValidate className={`${JOURNEY_TILE} desk:border-2 desk:bg-transparent`}>
            <FactField
              id="new-fact"
              label={copy.ask}
              value={text}
              onChange={(next) => {
                setText(next);
                keep(next);
                // Facts may arrive from a file or another device while someone types; the form stays.
                setOpen(true);
                setProblem(null);
                setNotKept(0);
                setOutcome("none");
              }}
              placeholder={copy.placeholder}
              problem={problem}
              autoFocus={open}
              ruled={desk}
              onEscape={canClose ? close : undefined}
            />
            {desk && <div className="mt-auto pt-4">{dock}</div>}
          </form>
        )}
        {facts.length > 0 && (
          <ul className={`${JOURNEY_STACK} desk:contents`}>
            {facts.map((fact) => (
              <li key={fact.id} className={JOURNEY_TILE}>
                <FactItem
                  fact={fact}
                  onEdit={(id, next) => {
                    const refused = vault.edit(id, next);
                    if (!refused) setOutcome("changed");
                    return refused;
                  }}
                  onRemove={(id) => {
                    vault.remove(id);
                    setOutcome("changed");
                    setToButton((n) => n + 1);
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
      <JourneySection title={copy.fileTitle} row>
        <VaultFileRow
          hasFacts={facts.length > 0}
          onExport={vault.exportFile}
          onImport={vault.importFile}
          onAdded={() => setOutcome("changed")}
        />
      </JourneySection>
    </JourneyScreen>
  );
}
