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
import { activePersonKey } from "@/features/people/activeKey";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
import { INK_ALERT } from "@/features/redpen/styles";
import { tabStore } from "@/features/redpen/useFlowPersistence";
import { FLOW_STORAGE_KEY } from "@/lib/flow/persist";
import { ROAST_LIMITS } from "@/lib/roast/schema";
import type { Fact } from "@/lib/vault/vault";

const copy = HOME_COPY.desk;
const PROBLEM_ID = "home-draft-problem";

/** With facts on the desk, "paste a whole post" would be the wrong advice. */
function inDeskWords(problem: DraftProblem | null): DraftProblem | null {
  if (problem?.kind === "empty") return { ...problem, message: copy.nothing };
  if (problem?.kind === "short") return { ...problem, message: copy.tooShort };
  return problem;
}

/** Starting the next post: a few lines, saved facts, or both (spec 038 T15). /try marks it on arrival. */
export function SecondVisit({ facts }: { facts: readonly Fact[] }) {
  const [draft, setDraft, forget] = useKeptDraft();
  const [slots, setSlots] = useState(() => emptySlots(facts.length));
  const [notKept, setNotKept] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const text = startingText(draft, facts, slots);
  const { problem: found, ready } = useDraftProblem(text, inputRef);
  const problem = facts.length > 0 ? inDeskWords(found) : found;
  const router = useRouter();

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
      label={HOME_COPY.draftLabel}
      minRows={3}
      problemId={problem ? PROBLEM_ID : undefined}
    />
  );

  return (
    <form onSubmit={submit} noValidate className={facts.length > 0 ? "mt-[84px] sm:mt-[116px]" : "mt-10"}>
      {facts.length > 0 ? (
        <FactTable facts={facts} slots={slots} onSlots={setSlots}>
          {writing}
        </FactTable>
      ) : (
        <div className="border border-foreground bg-[var(--sheet)] px-[18px] py-4 lg:px-7 lg:py-6">{writing}</div>
      )}
      <DraftProblemNote id={PROBLEM_ID} problem={problem} />
      {notKept && (
        <p role="alert" className={`mt-6 ${INK_ALERT}`}>
          {HOME_COPY.draftRefused}{" "}
          <Link href="/try" className="underline underline-offset-4">
            {HOME_COPY.draftOpenEditor}
          </Link>
        </p>
      )}
      <div className="mt-6">
        <DraftSubmit label={copy.start} problem={problem} />
      </div>
    </form>
  );
}
