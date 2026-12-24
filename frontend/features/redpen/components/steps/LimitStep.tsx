"use client";

import type { ReactNode, RefObject } from "react";
import Link from "next/link";
import type { FixQuestion } from "@/lib/fix/schema";
import { proPlan } from "@/features/offer/content";
import { marginOf } from "@/features/home/copy";
import { PenBoxes } from "@/features/home/components/PenBoxes";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { ACTION_ROW, INK_ALERT, LARGE_SOLID_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { AccessCodeForm } from "@/features/redpen/components/AccessCodeForm";
import { ToldSheet } from "@/features/redpen/components/ToldSheet";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface LimitStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** The code problem takes focus instead of the heading: on a phone it is far below it. */
  errorRef: RefObject<HTMLParagraphElement | null>;
  /** How many free posts an account gets. */
  free: number;
  draft: string;
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  onChange: () => void;
  initialCode: string;
  onUseCode: (code: string) => void;
  busy: boolean;
  /** A problem with the last code: wrong, used up, or an outage. Null when only the free posts ran out. */
  error: string | null;
  notice: ReactNode;
}

const copy = STEP_COPY.limit;

/** The free posts are used (spec 038, canvas row 17): what is waiting to be written, beside what Pro costs and gives. */
export function LimitStep(props: LimitStepProps) {
  const { headingRef, errorRef, free, draft, questions, answers, onChange, initialCode, onUseCode, busy, error, notice } = props;
  const margin = marginOf({ plan: "free", remaining: 0, limit: free });

  return (
    <div>
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      <p className="mt-4 text-lg text-muted-foreground">{copy.body}</p>
      {notice}
      {margin.kind === "free" && (
        <div className="mt-6 flex items-center gap-4">
          <PenBoxes margin={margin} small />
          <div>
            <p className="font-bold text-foreground">{margin.summary}</p>
            <p className="text-muted-foreground">{copy.proAdds(proPlan.periodFixes)}</p>
          </div>
        </div>
      )}
      <div className="grid gap-x-14 md:grid-cols-2 md:items-start">
        <section aria-labelledby="limit-waiting" className="mt-8">
          <h2 id="limit-waiting" className="mb-3 text-muted-foreground">
            {copy.waiting}
          </h2>
          <ToldSheet draft={draft} questions={questions} answers={answers} />
        </section>
        <section aria-labelledby="limit-pro" className="mt-8">
          <h2 id="limit-pro" className="text-[26px] font-bold leading-tight text-foreground">
            {copy.price(proPlan.price.inr)}
          </h2>
          <p className="mt-1 text-lg text-muted-foreground">{copy.paidOnce}</p>
          <ul className="mt-4 text-lg text-foreground">
            {proPlan.inShort.map((line) => (
              <li key={line} className="border-t border-[var(--hairline)] py-3 first:border-t-0">
                {line}
              </li>
            ))}
          </ul>
          <div className={ACTION_ROW}>
            <Link href="/pricing" className={`${LARGE_SOLID_BUTTON} w-full sm:w-auto`}>
              {REDPEN_COPY.paywallLink}
            </Link>
            <button type="button" onClick={onChange} disabled={busy} className={TEXT_BUTTON}>
              {copy.change}
            </button>
          </div>
          <div className="mt-5">
            <AccessCodeForm
              id="fix-access-code"
              label={REDPEN_COPY.paywallCodeLabel}
              initialCode={initialCode}
              onUseCode={onUseCode}
              busy={busy}
              boxed
            />
          </div>
          {error && (
            <p ref={errorRef} role="alert" tabIndex={-1} className={`${INK_ALERT} mt-4`}>
              {error}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
