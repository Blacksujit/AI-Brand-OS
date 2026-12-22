"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PenBoxes } from "@/features/home/components/PlanMargin";
import { freePostsLine, HOME_COPY, marginOf } from "@/features/home/copy";
import { checkDraft, type DraftProblem } from "@/features/home/draftCheck";
import { handOffDraft } from "@/features/home/handoff";
import { useKeptDraft } from "@/features/home/useKeptDraft";
import { activePersonKey } from "@/features/people/activeKey";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
import {
  ACTION_ROW,
  INK_ALERT,
  LARGE_OFF_BUTTON,
  LARGE_SOLID_BUTTON,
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
/** The first letters of any draft read as "the same thing over and over", so typing gets this long before we object. */
const REFUSE_AFTER_MS = 500;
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
  const [problem, setProblem] = useState<DraftProblem | null>(null);
  const [notKept, setNotKept] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const router = useRouter();

  useEffect(() => {
    const check = checkDraft(post);
    if (check.kind !== "refused") return;
    const timer = setTimeout(() => setProblem(check), REFUSE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [post]);

  function edit(text: string): void {
    const check = checkDraft(text);
    setPost(text);
    setNotKept(false);
    // The same problem stays up while they type, so the page doesn't jump; anything else is judged afresh.
    setProblem((shown) => (shown && check.kind !== "ok" && check.kind === shown.kind ? check : null));
  }

  function replaceWith(text: string): void {
    edit(text);
    inputRef.current?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const check = checkDraft(post);
    if (check.kind !== "ok") {
      setProblem(check);
      inputRef.current?.focus();
      return;
    }
    const store = tabStore();
    if (store && handOffDraft(store, post, activePersonKey(FLOW_STORAGE_KEY))) {
      forget();
      router.push("/try");
      return;
    }
    setNotKept(true);
  }

  const refused = problem?.kind === "refused";
  const offerSample = post.trim() === "" || refused;
  return (
    <form onSubmit={submit} noValidate>
      {greeting && <p className="mb-2 font-hand text-[32px] leading-none text-[var(--pen)]">{greeting}</p>}
      <h1 className={`font-display uppercase ${STEP_HEADING} ${PAGE_HEADING_SIZE} text-balance`}>{copy.title}</h1>
      <p className="mt-[18px] max-w-[52ch] text-pretty text-lg text-muted-foreground">{copy.sub}</p>
      <div className="mt-11">
        <LivePenInput
          id="first-draft"
          look="sheet"
          inputRef={inputRef}
          value={post}
          onChange={edit}
          maxLength={ROAST_LIMITS.postMax}
          placeholder={HOME_COPY.draftPlaceholder}
          label={HOME_COPY.draftLabel}
          minRows={8}
          problemId={problem ? PROBLEM_ID : undefined}
        />
      </div>
      {problem && (
        <p id={PROBLEM_ID} role="alert" className={`mt-6 ${INK_ALERT}`}>
          {problem.message}
        </p>
      )}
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
        <button type="submit" aria-disabled={refused} className={`${refused ? LARGE_OFF_BUTTON : LARGE_SOLID_BUTTON} w-full sm:w-auto`}>
          {HOME_COPY.draftButton}
        </button>
        <button type="button" onClick={() => replaceWith(offerSample ? sampleText() : "")} className={TEXT_BUTTON}>
          {offerSample ? copy.sample : copy.clear}
        </button>
      </div>
    </form>
  );
}
