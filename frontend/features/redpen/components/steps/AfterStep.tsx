"use client";

import { useState, type RefObject } from "react";
import Link from "next/link";
import { useFirstName } from "@/features/auth/useFirstName";
import { FactPile } from "@/features/home/components/FactPile";
import { WeeksRow } from "@/features/home/components/WeeksRow";
import { JourneyActions } from "@/features/layout/components/JourneyActions";
import { JourneyScreen, JourneySection } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_LINK, JOURNEY_SHEET, JOURNEY_SHEET_END, JOURNEY_SMALL } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { proPlan } from "@/features/offer/content";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { KeepFacts } from "@/features/vault/components/KeepFacts";
import type { VaultSaveCounts } from "@/features/vault/useFactVault";
import type { FlowRewrite } from "@/lib/flow/types";
import { RECENT_LIMITS, type RecentPost } from "@/lib/posts/recent";
import { isFirstWeek, weeksWritten } from "@/lib/posts/weeks";
import { answersToKeep, factsOfAnswers, type AskedAnswer, type Fact } from "@/lib/vault/vault";

interface AfterStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  rewrite: FlowRewrite;
  /** How many free posts an account gets. */
  free: number;
  /** Finished posts on this device, newest first. */
  posts: readonly RecentPost[];
  answers: readonly AskedAnswer[];
  /** Everything saved, newest first. */
  facts: readonly Fact[];
  onKeep: () => VaultSaveCounts;
  storageRefused: boolean;
  onBack: () => void;
  onStartOver: () => void;
}

const copy = STEP_COPY.after;

/** After the post (spec 039, "After"): the week is struck off, what was kept for next time, and the way home. */
export function AfterStep({ headingRef, rewrite, free, posts, answers, facts, onKeep, storageRefused, onBack, onStartOver }: AfterStepProps) {
  const desk = useDesk();
  const person = useFirstName();
  const [now] = useState(() => new Date());
  // A browser that refused to store the list still has this post on screen, so it counts.
  const written = posts.length > 0 ? posts : [{ at: now.toISOString() }];
  const weeks = weeksWritten(written, now);
  const used = rewrite.paid ? null : free - rewrite.result.remaining;
  const kept = factsOfAnswers(facts, answers);
  // Fixed when the screen opens: keeping them here shows KeepFacts' own result, and focus stays in it.
  const [toKeep] = useState(() => answersToKeep(facts, answers));
  // Someone with a Pro code may have no account, and Home would ask them to sign in.
  const home = person === null || person.signedIn;

  const actions = (
    <JourneyActions
      button={
        home ? (
          <Link href="/home" className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}>
            {copy.home}
          </Link>
        ) : (
          <button type="button" onClick={onStartOver} className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}>
            {copy.another}
          </button>
        )
      }
      links={
        <>
          <button type="button" onClick={onBack} className={JOURNEY_LINK}>
            {copy.back}
          </button>
          {home && (
            <button type="button" onClick={onStartOver} className={JOURNEY_LINK}>
              {copy.another}
            </button>
          )}
        </>
      }
    />
  );
  const saved =
    toKeep > 0 ? (
      <KeepFacts count={toKeep} onSave={onKeep} storageRefused={storageRefused} hasDesk={person?.signedIn ?? false} />
    ) : (
      kept.length > 0 && (
        <JourneySection title={copy.kept(kept.length)}>
          <FactPile facts={kept} />
        </JourneySection>
      )
    );

  return (
    <JourneyScreen
      headingRef={headingRef}
      title={isFirstWeek(weeks, written.length, used) ? copy.firstWeek : weeks.thisWeek ? copy.week : copy.done}
      bird
      dock={!desk && actions}
      aside={desk && saved}
    >
      <div className={JOURNEY_SHEET}>
        <WeeksRow weeks={weeks} more={posts.length >= RECENT_LIMITS.entries} />
        {desk && <div className={JOURNEY_SHEET_END}>{actions}</div>}
      </div>
      {!desk && saved}
      {!rewrite.paid && (
        <JourneySection
          title={copy.channels}
          action={
            <Link href="/pricing" className={JOURNEY_LINK}>
              {copy.seePro}
            </Link>
          }
        >
          <p className={JOURNEY_SMALL}>{copy.partOfPro(proPlan.price.inr)}</p>
        </JourneySection>
      )}
    </JourneyScreen>
  );
}
