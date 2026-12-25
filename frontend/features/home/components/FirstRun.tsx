"use client";

import { useRef, type FormEvent } from "react";
import { BirdLayer } from "@/features/bird/components/BirdLayer";
import { DraftProblemNote, DraftSubmit } from "@/features/home/components/DraftSubmit";
import { FreePosts } from "@/features/home/components/FreePosts";
import { StartStopNote } from "@/features/home/components/StartStopNote";
import { HOME_COPY } from "@/features/home/copy";
import { useDraftBird } from "@/features/home/useDraftBird";
import { useDraftProblem } from "@/features/home/useDraftProblem";
import { useKeptDraft } from "@/features/home/useKeptDraft";
import { useStartPost } from "@/features/home/useStartPost";
import { JourneyScreen } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_HELP, JOURNEY_LINK } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
import { sampleText } from "@/features/sample/sampleDraft";
import type { FixAllowanceResponse } from "@/lib/fix/schema";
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
  const desk = useDesk();
  const [post, setPost, forget] = useKeptDraft();
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const { problem, ready } = useDraftProblem(post, inputRef);
  const { bird, scene, noteRef, noteFits, onMarked } = useDraftBird(desk);
  const { stop, start } = useStartPost(post, forget);

  function replaceWith(text: string): void {
    setPost(text);
    inputRef.current?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (ready()) start();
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
  const sample = (
    <button type="button" onClick={() => replaceWith(offerSample ? sampleText() : "")} className={`${JOURNEY_LINK} mb-2 desk:mb-0`}>
      {offerSample ? copy.sample : copy.clear}
    </button>
  );
  const dock = (
    <>
      <DraftProblemNote id={PROBLEM_ID} problem={problem} />
      <StartStopNote stop={stop} onReplace={() => start(true)} />
      {!desk && sample}
      <DraftSubmit label={HOME_COPY.draftButton} problem={problem} />
    </>
  );
  const hello = greeting && <p className="max-w-[70%] truncate font-hand text-[32px] leading-10 text-[var(--pen)] desk:max-w-full desk:text-[40px] desk:leading-[48px]">{greeting}</p>;
  const about = (
    <>
      <p className={JOURNEY_HELP}>{copy.sub}</p>
      <FreePosts allowance={allowance} />
    </>
  );
  return (
    <form onSubmit={submit} noValidate>
      <JourneyScreen
        title={copy.title}
        perch={!desk && hello}
        dock={!desk && dock}
        aside={
          desk && (
            <>
              {hello}
              {about}
            </>
          )
        }
        tabs
      >
        <LivePenInput
          id="first-draft"
          look="sheet"
          inputRef={inputRef}
          value={post}
          onChange={setPost}
          maxLength={ROAST_LIMITS.postMax}
          placeholder={HOME_COPY.draftPlaceholder}
          label={HOME_COPY.draftLabel}
          minRows={6}
          problemId={problem ? PROBLEM_ID : undefined}
          sheetRef={bird.stageRef}
          overlay={overlay}
          onMarked={onMarked}
        />
        {desk ? (
          <div className="mt-6">
            {dock}
            <span className="ml-6">{sample}</span>
          </div>
        ) : (
          about
        )}
      </JourneyScreen>
    </form>
  );
}
