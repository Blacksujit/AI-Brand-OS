"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BirdLayer } from "@/features/bird/BirdLayer";
import { DraftProblemNote, DraftSubmit } from "@/features/home/components/DraftSubmit";
import { FreePosts } from "@/features/home/components/FreePosts";
import { HOME_COPY } from "@/features/home/copy";
import { handOffDraft } from "@/features/home/handoff";
import { useDraftBird } from "@/features/home/useDraftBird";
import { useDraftProblem } from "@/features/home/useDraftProblem";
import { useKeptDraft } from "@/features/home/useKeptDraft";
import { JourneyScreen } from "@/features/layout/JourneyScreen";
import { JOURNEY_ALERT, JOURNEY_HELP, JOURNEY_LINK } from "@/features/layout/styles";
import { activePersonKey } from "@/features/people/activeKey";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
import { tabStore } from "@/features/redpen/useFlowPersistence";
import { sampleText } from "@/features/sample/sampleDraft";
import type { FixAllowanceResponse } from "@/lib/fix/schema";
import { FLOW_STORAGE_KEY } from "@/lib/flow/persist";
import { ROAST_LIMITS } from "@/lib/roast/schema";

const copy = HOME_COPY.firstRun;
const PROBLEM_ID = "first-draft-problem";

interface FirstRunProps {
  greeting: string | null;
  /** undefined = still reading; null = could not be read. */
  allowance: FixAllowanceResponse | null | undefined;
}

/** The first visit (spec 038, canvas row 11): one sheet to paste a draft on. Pressing the button marks it on /try. */
export function FirstRun({ greeting, allowance }: FirstRunProps) {
  const [post, setPost, forget] = useKeptDraft();
  const [notKept, setNotKept] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const { problem, ready } = useDraftProblem(post, inputRef);
  const { bird, scene, noteRef, noteFits, onMarked } = useDraftBird();
  const router = useRouter();

  function edit(text: string): void {
    setPost(text);
    setNotKept(false);
  }

  function replaceWith(text: string): void {
    edit(text);
    inputRef.current?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!ready()) return;
    const store = tabStore();
    if (store && handOffDraft(store, post, activePersonKey(FLOW_STORAGE_KEY))) {
      forget();
      router.push("/try");
      return;
    }
    setNotKept(true);
  }

  const empty = scene.kind === "empty";
  const overlay = (
    <>
      {scene.kind !== "still" && noteFits && (
        <span
          key={scene.id}
          ref={noteRef}
          aria-hidden={empty || undefined}
          className={`pointer-events-none absolute left-24 font-hand text-[38px] leading-none text-[var(--pen)] sm:bottom-[50px] sm:left-[120px] sm:text-[46px] ${empty ? "bottom-[34px]" : "bottom-3"} ${bird.phase === "off" ? "" : "opacity-0"} ${scene.text === post ? "" : "invisible"}`}
        >
          {empty ? copy.startHere : copy.toCut(scene.marks)}
        </span>
      )}
      <BirdLayer layerRef={bird.layerRef} />
    </>
  );
  const offerSample = post.trim() === "" || problem?.kind === "refused";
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
      <button type="button" onClick={() => replaceWith(offerSample ? sampleText() : "")} className={`${JOURNEY_LINK} mb-2`}>
        {offerSample ? copy.sample : copy.clear}
      </button>
      <DraftSubmit label={HOME_COPY.draftButton} problem={problem} />
    </>
  );
  return (
    <form onSubmit={submit} noValidate>
      <JourneyScreen
        title={copy.title}
        perch={greeting && <p className="max-w-[70%] truncate font-hand text-[32px] leading-10 text-[var(--pen)]">{greeting}</p>}
        dock={dock}
        tabs
      >
        <LivePenInput
          id="first-draft"
          look="sheet"
          inputRef={inputRef}
          value={post}
          onChange={edit}
          maxLength={ROAST_LIMITS.postMax}
          placeholder={HOME_COPY.draftPlaceholder}
          label={HOME_COPY.draftLabel}
          minRows={6}
          problemId={problem ? PROBLEM_ID : undefined}
          sheetRef={bird.stageRef}
          overlay={overlay}
          onMarked={onMarked}
        />
        <p className={JOURNEY_HELP}>{copy.sub}</p>
        <FreePosts allowance={allowance} />
      </JourneyScreen>
    </form>
  );
}
