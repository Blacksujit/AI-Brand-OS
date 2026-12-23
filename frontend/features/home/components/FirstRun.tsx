"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BirdLayer } from "@/features/bird/BirdLayer";
import { DraftProblemNote, DraftSubmit } from "@/features/home/components/DraftSubmit";
import { PenBoxes } from "@/features/home/components/PlanMargin";
import { freePostsLine, HOME_COPY, marginOf } from "@/features/home/copy";
import { handOffDraft } from "@/features/home/handoff";
import { useDraftBird } from "@/features/home/useDraftBird";
import { useDraftProblem } from "@/features/home/useDraftProblem";
import { useKeptDraft } from "@/features/home/useKeptDraft";
import { activePersonKey } from "@/features/people/activeKey";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
import {
  ACTION_ROW,
  INK_ALERT,
  PAGE_HEADING_SIZE,
  STEP_HEADING,
  TEXT_BUTTON,
} from "@/features/redpen/styles";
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

/** The free posts as pen boxes. Nothing for Pro, an ended code or an unread count: no number is guessed. */
function FreePosts({ allowance }: Pick<FirstRunProps, "allowance">) {
  const margin = marginOf(allowance);
  // Holds the row's place, so the button doesn't move under a finger when the count arrives.
  if (margin.kind === "loading") return <div className="mt-6 min-h-[48px]" />;
  if (margin.kind !== "free" || allowance?.plan !== "free") return null;
  const line = freePostsLine(allowance.remaining, allowance.limit);
  return (
    <div className="mt-6 flex min-h-[48px] items-center gap-4">
      <PenBoxes margin={margin} small />
      <p className="leading-snug text-foreground">
        <strong className="block">{line.count}</strong>
        {line.note && <span className="text-muted-foreground">{line.note}</span>}
      </p>
    </div>
  );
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
  return (
    <form onSubmit={submit} noValidate>
      {greeting && <p className="mb-2 font-hand text-[32px] leading-none text-[var(--pen)]">{greeting}</p>}
      <h1 className={`font-display uppercase ${STEP_HEADING} ${PAGE_HEADING_SIZE} text-balance`}>{copy.title}</h1>
      <p className="mt-[18px] max-w-[52ch] text-pretty text-lg text-muted-foreground">{copy.sub}</p>
      {/* Leaves the bird room to stand on the sheet, clear of the words above. */}
      <div className="mt-12 sm:mt-11">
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
      </div>
      <DraftProblemNote id={PROBLEM_ID} problem={problem} />
      {notKept && (
        <p role="alert" className={`mt-6 ${INK_ALERT}`}>
          {HOME_COPY.draftRefused}{" "}
          <Link href="/try" className="underline underline-offset-4">
            {HOME_COPY.draftOpenEditor}
          </Link>
        </p>
      )}
      <FreePosts allowance={allowance} />
      <div className={ACTION_ROW}>
        <DraftSubmit label={HOME_COPY.draftButton} problem={problem} />
        <button type="button" onClick={() => replaceWith(offerSample ? sampleText() : "")} className={TEXT_BUTTON}>
          {offerSample ? copy.sample : copy.clear}
        </button>
      </div>
    </form>
  );
}
