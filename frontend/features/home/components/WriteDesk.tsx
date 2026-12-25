"use client";

import { useRef, type FormEvent } from "react";
import Link from "next/link";
import { DraftProblemNote, DraftSubmit } from "@/features/home/components/DraftSubmit";
import { FactDesk } from "@/features/home/components/FactDesk";
import { StartStopNote } from "@/features/home/components/StartStopNote";
import { HOME_COPY } from "@/features/home/copy";
import type { DraftProblem } from "@/features/home/draftCheck";
import { startingText } from "@/features/home/factDesk";
import { useDraftProblem } from "@/features/home/useDraftProblem";
import { useKeptDraft } from "@/features/home/useKeptDraft";
import { usePickedFacts } from "@/features/home/usePickedFacts";
import { useStartPost } from "@/features/home/useStartPost";
import { JourneyLoading, JourneyScreen, JourneySection } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_HELP, JOURNEY_LINK, JOURNEY_SHEET, JOURNEY_SHEET_END } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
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
  const desk = useDesk();
  const [draft, setDraft, forgetDraft] = useKeptDraft();
  const [slots, setSlots, forgetPicked] = usePickedFacts(facts);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const text = startingText(draft, facts, slots);
  const { problem: found, ready } = useDraftProblem(text, inputRef);
  const problem = facts.length > 0 ? inDeskWords(found) : found;
  const { stop, start } = useStartPost(text, () => {
    forgetDraft();
    forgetPicked();
  });
  const hasFacts = facts.length > 0;

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (ready()) start();
  }

  const writing = (
    <LivePenInput
      id="home-draft"
      look="inset"
      inputRef={inputRef}
      value={draft}
      onChange={setDraft}
      maxLength={ROAST_LIMITS.postMax}
      placeholder={copy.placeholder}
      label={!hasFacts ? HOME_COPY.draftLabel : desk ? copy.labelBeside : copy.label}
      minRows={desk ? 6 : hasFacts ? 2 : 3}
      problemId={problem ? PROBLEM_ID : undefined}
    />
  );

  const dock = (
    <>
      <DraftProblemNote id={PROBLEM_ID} problem={problem} />
      <StartStopNote stop={stop} onReplace={() => start(true)} />
      <DraftSubmit label={copy.start} problem={problem} />
    </>
  );

  return (
    <form onSubmit={submit} noValidate>
      {hasFacts ? (
        // The bird and the cards are measured where they start, so another layout gets a new desk. Text and picks live here.
        <FactDesk key={desk ? "desk" : "phone"} desk={desk} facts={facts} slots={slots} onSlots={setSlots} writing={writing} dock={dock} />
      ) : (
        <JourneyScreen title={copy.title} bird dock={!desk && dock} aside={desk && <NoFacts />} tabs>
          <div className={JOURNEY_SHEET}>
            {writing}
            {desk && <div className={JOURNEY_SHEET_END}>{dock}</div>}
          </div>
          <p className={JOURNEY_HELP}>{copy.subNoFacts}</p>
        </JourneyScreen>
      )}
    </form>
  );
}

/** The facts column before there are any. */
function NoFacts() {
  return (
    <JourneySection
      title={copy.facts}
      action={
        <Link href="/facts?add=1" className={JOURNEY_LINK}>
          {HOME_COPY.week.addFact}
        </Link>
      }
    >
      <p className="text-muted-foreground">{HOME_COPY.week.noFacts}</p>
    </JourneySection>
  );
}
