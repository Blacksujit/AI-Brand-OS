"use client";

import type { ReactNode, RefObject } from "react";
import Link from "next/link";
import type { FixQuestion } from "@/lib/fix/schema";
import type { RecentPost } from "@/lib/posts/recent";
import { PostRows } from "@/features/home/components/PostShelf";
import { JourneyActions } from "@/features/layout/components/JourneyActions";
import { JourneyScreen, JourneySection } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_ALERT, JOURNEY_LINK, JOURNEY_SHEET_END, JOURNEY_SMALL } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { proPlan } from "@/features/offer/content";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { AccessCodeForm } from "@/features/redpen/components/AccessCodeForm";
import { ToldSheet } from "@/features/redpen/components/ToldSheet";
import { StepPerch } from "@/features/redpen/components/steps/StepPerch";

interface LimitStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** The code problem takes focus instead of the heading: on a phone it is far below it. */
  errorRef: RefObject<HTMLParagraphElement | null>;
  /** How many free posts an account gets. */
  free: number;
  /** The posts on this device, newest first. It can hold fewer than were written. */
  posts: readonly RecentPost[];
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

/** The free posts are used (spec 039, "Free posts used"): the posts they made, the one still waiting, and what Pro gives and costs. */
export function LimitStep(props: LimitStepProps) {
  const { headingRef, errorRef, free, posts, draft, questions, answers, onChange, initialCode, onUseCode, busy, error, notice } = props;
  const desk = useDesk();
  const written = posts.slice(0, free);
  const listed = written.length > 0;

  const actions = (
    <JourneyActions
      button={
        <Link href="/pricing" className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}>
          {REDPEN_COPY.paywallLink}
        </Link>
      }
      links={
        <Link href="/home" className={JOURNEY_LINK}>
          {copy.notNow}
        </Link>
      }
    />
  );
  const pro = (
    <JourneySection title={copy.keepGoing}>
      <ul className="divide-y divide-[var(--hairline)]">
        {proPlan.inShort.map((line) => (
          <li key={line} className="py-3">
            {line}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-2xl font-extrabold leading-8">{copy.price(proPlan.price.inr)}</p>
      <p className={JOURNEY_SMALL}>{copy.paidOnce}</p>
      {desk && <div className={JOURNEY_SHEET_END}>{actions}</div>}
    </JourneySection>
  );
  // Focus scrolls here from the top of the page; the margin keeps it above the dock.
  const code = (
    <div className="mt-6 [&_input]:scroll-mb-40">
      <AccessCodeForm id="fix-access-code" label={REDPEN_COPY.paywallCodeLabel} initialCode={initialCode} onUseCode={onUseCode} busy={busy} boxed />
      {error && (
        <p ref={errorRef} role="alert" tabIndex={-1} className={`${JOURNEY_ALERT} mt-4 scroll-mb-40`}>
          {error}
        </p>
      )}
    </div>
  );
  const change = (
    <button type="button" onClick={onChange} disabled={busy} className={JOURNEY_LINK}>
      {copy.change}
    </button>
  );
  const waiting = <ToldSheet draft={draft} questions={questions} answers={answers} />;

  return (
    <JourneyScreen
      headingRef={headingRef}
      title={copy.title(written.length, free)}
      perch={<StepPerch>{listed ? copy.copyThese : copy.finish}</StepPerch>}
      dock={!desk && actions}
      aside={
        desk && (
          <>
            {pro}
            {code}
          </>
        )
      }
    >
      {listed ? (
        <>
          <div className="border border-foreground bg-[var(--sheet)] px-4 desk:px-8">
            <PostRows posts={written} />
          </div>
          {notice}
          <JourneySection title={copy.waiting} action={change}>
            {waiting}
          </JourneySection>
        </>
      ) : (
        <>
          {waiting}
          <div className="mt-2">{change}</div>
          {notice}
        </>
      )}
      {!desk && pro}
      {!desk && code}
    </JourneyScreen>
  );
}
