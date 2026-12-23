"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { activePersonKey } from "@/features/people/activeKey";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
import { INK_ALERT } from "@/features/redpen/styles";
import { tabStore } from "@/features/redpen/useFlowPersistence";
import { DraftProblemNote, DraftSubmit } from "@/features/home/components/DraftSubmit";
import { HOME_COPY } from "@/features/home/copy";
import { handOffDraft } from "@/features/home/handoff";
import { useDraftProblem } from "@/features/home/useDraftProblem";
import { useKeptDraft } from "@/features/home/useKeptDraft";
import { FLOW_STORAGE_KEY } from "@/lib/flow/persist";
import { ROAST_LIMITS } from "@/lib/roast/schema";

const copy = HOME_COPY;
const PROBLEM_ID = "home-draft-problem";

/** The draft card: hands the text to the editor (spec 036 S4), which marks it on arrival (spec 038). */
export function DraftBox() {
  const [post, setPost, forget] = useKeptDraft();
  const [notKept, setNotKept] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const { problem, ready } = useDraftProblem(post, inputRef);
  const router = useRouter();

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

  return (
    <form
      onSubmit={submit}
      className="relative mt-12 -rotate-[0.6deg] border border-foreground bg-[var(--sheet)] p-6 text-foreground shadow-[6px_6px_0_currentColor] motion-reduce:rotate-0 sm:p-8"
    >
      <span aria-hidden="true" className="absolute -top-3 left-10 h-6 w-24 -rotate-[4deg] bg-[#E6DBA9] opacity-90" />
      <LivePenInput
        id="home-draft"
        inputRef={inputRef}
        value={post}
        onChange={(text) => {
          setPost(text);
          setNotKept(false);
        }}
        maxLength={ROAST_LIMITS.postMax}
        placeholder={copy.draftPlaceholder}
        label={copy.draftLabel}
        minRows={4}
        problemId={problem ? PROBLEM_ID : undefined}
      />
      <DraftProblemNote id={PROBLEM_ID} problem={problem} />
      {notKept && (
        <p role="alert" className={`mt-4 ${INK_ALERT}`}>
          {copy.draftRefused}{" "}
          <Link href="/try" className="underline underline-offset-4">
            {copy.draftOpenEditor}
          </Link>
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <DraftSubmit label={copy.draftButton} problem={problem} />
        <span className="min-w-0 flex-1 basis-60 text-sm text-muted-foreground">{copy.draftNote}</span>
      </div>
    </form>
  );
}
