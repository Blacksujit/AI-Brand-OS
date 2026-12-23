"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DraftProblemNote, DraftSubmit } from "@/features/home/components/DraftSubmit";
import { FactTable } from "@/features/home/components/FactTable";
import { HOME_COPY } from "@/features/home/copy";
import type { DraftProblem } from "@/features/home/draftCheck";
import { emptySlots, startingText } from "@/features/home/factDesk";
import { handOffDraft } from "@/features/home/handoff";
import { useDraftProblem } from "@/features/home/useDraftProblem";
import { useKeptDraft } from "@/features/home/useKeptDraft";
import { JourneyLoading, JourneyScreen } from "@/features/layout/JourneyScreen";
import { JOURNEY_ALERT, JOURNEY_HELP, JOURNEY_SHEET } from "@/features/layout/styles";
import { activePersonKey } from "@/features/people/activeKey";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
import { tabStore } from "@/features/redpen/useFlowPersistence";
import { FLOW_STORAGE_KEY } from "@/lib/flow/persist";
import { ROAST_LIMITS } from "@/lib/roast/schema";
import { useFactVault } from "@/features/vault/useFactVault";
import type { Fact } from "@/lib/vault/vault";

const copy = HOME_COPY.desk;
const PROBLEM_ID = "home-draft-problem";

/** With facts on the desk, "paste a whole post" would be the wrong advice. */
function inDeskWords(problem: DraftProblem | null): DraftProblem | null {
  if (problem?.kind === "empty") return { ...problem, message: copy.nothing };
  if (problem?.kind === "short") return { ...problem, message: copy.tooShort };
  return problem;
}

/** The Write screen (spec 039). The kept draft and the facts live in this browser, so nothing shows before they are read. */
export function WriteScreen() {
  // Only reads facts, so the free limit doesn't matter here.
  const vault = useFactVault(false);
  if (!vault.loaded) return <JourneyLoading />;
  return <WriteDesk facts={vault.facts} />;
}

/** Starting the next post: a few lines, saved facts, or both (spec 038 T15). /try marks it on arrival. */
function WriteDesk({ facts }: { facts: readonly Fact[] }) {
  const [draft, setDraft, forget] = useKeptDraft();
  const [slots, setSlots] = useState(() => emptySlots(facts.length));
  const [notKept, setNotKept] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const text = startingText(draft, facts, slots);
  const { problem: found, ready } = useDraftProblem(text, inputRef);
  const problem = facts.length > 0 ? inDeskWords(found) : found;
  const router = useRouter();
  const hasFacts = facts.length > 0;

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!ready()) return;
    const store = tabStore();
    if (store && handOffDraft(store, text, activePersonKey(FLOW_STORAGE_KEY))) {
      forget();
      router.push("/try");
      return;
    }
    setNotKept(true);
  }

  const writing = (
    <LivePenInput
      id="home-draft"
      look="inset"
      inputRef={inputRef}
      value={draft}
      onChange={(next) => {
        setDraft(next);
        setNotKept(false);
      }}
      maxLength={ROAST_LIMITS.postMax}
      placeholder={copy.placeholder}
      label={hasFacts ? copy.label : HOME_COPY.draftLabel}
      minRows={hasFacts ? 2 : 3}
      problemId={problem ? PROBLEM_ID : undefined}
    />
  );

  const dock = (
    <>
      <DraftProblemNote id={PROBLEM_ID} problem={problem} />
      {notKept && (
        <p role="alert" className={`mb-4 ${JOURNEY_ALERT}`}>
          {HOME_COPY.draftRefused}{" "}
          <Link href="/try" className="underline underline-offset-4">
            {HOME_COPY.draftOpenEditor}
          </Link>
        </p>
      )}
      <DraftSubmit label={copy.start} problem={problem} />
    </>
  );

  return (
    <form onSubmit={submit} noValidate>
      <JourneyScreen title={copy.title} bird={!hasFacts} dock={dock} tabs>
        {hasFacts ? (
          <FactTable facts={facts} slots={slots} onSlots={setSlots}>
            {writing}
          </FactTable>
        ) : (
          <>
            <div className={JOURNEY_SHEET}>{writing}</div>
            <p className={JOURNEY_HELP}>{copy.subNoFacts}</p>
          </>
        )}
      </JourneyScreen>
    </form>
  );
}
