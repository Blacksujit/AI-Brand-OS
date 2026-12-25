"use client";

import { useEffect, useState, type RefObject } from "react";
import { JourneyActions } from "@/features/layout/components/JourneyActions";
import { JourneyScreen, JourneySection } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_ALERT, JOURNEY_LINK } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { mergePhrases } from "@/lib/judge/merge";
import { markablePhrases } from "@/lib/roast/markup";
import type { RoastResponse } from "@/lib/roast/schema";
import { shareText } from "@/lib/roast/share";
import { shareUrl } from "@/features/roast/api";
import { RoastNotes } from "@/features/roast/components/RoastNotes";
import { RoastSheet } from "@/features/roast/components/RoastSheet";
import { ShareBar } from "@/features/roast/components/ShareBar";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";

interface MarkedStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  roast: RoastResponse;
  post: string;
  onFix: () => void;
  onRetry: () => void;
  onBack: () => void;
  busy: boolean;
  error: string | null;
}

const copy = STEP_COPY.marked;

/** The marked draft, what it says in plain words, and the notes on it; "Fix it" is the one primary action. */
export function MarkedStep({ headingRef, roast, post, onFix, onRetry, onBack, busy, error }: MarkedStepProps) {
  const desk = useDesk();
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const actions = (
    <>
      {error && (
        <p role="alert" className={`mb-4 ${JOURNEY_ALERT}`}>
          {error}
        </p>
      )}
      <JourneyActions
        button={
          <button type="button" onClick={onFix} disabled={busy} className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}>
            {copy.fixIt}
          </button>
        }
        links={
          <button type="button" onClick={onBack} disabled={busy} className={JOURNEY_LINK}>
            {copy.back}
          </button>
        }
      />
    </>
  );

  if (!roast.scored) {
    // Not English: the plain reason instead of a false 0; questions still work (spec 002 US4).
    return (
      <JourneyScreen headingRef={headingRef} title={copy.title} bird dock={!desk && actions}>
        <p className={JOURNEY_ALERT}>{roast.message}</p>
        {desk && <div className="mt-6">{actions}</div>}
      </JourneyScreen>
    );
  }

  const phrases = mergePhrases(markablePhrases(roast.signals), roast.judgeSpans ?? []);
  const notes = (
    <>
      <JourneySection title={copy.notes}>
        <RoastNotes result={roast} />
      </JourneySection>
      <JourneySection title={copy.shareScore}>
        <ShareBar text={shareText(roast.score, roast.roast.headline)} url={shareUrl(origin, roast.share.token)} />
      </JourneySection>
    </>
  );
  return (
    <JourneyScreen headingRef={headingRef} title={copy.title} bird={phrases.length === 0} dock={!desk && actions} aside={desk && notes}>
      <RoastSheet key={roast.share.token ?? post} result={roast} post={post} phrases={phrases} onRetry={onRetry} retrying={busy} />
      {/* Under a draft of any length the button stays in the window. */}
      {desk ? <div className="sticky bottom-0 z-10 mt-4 bg-background py-4">{actions}</div> : notes}
    </JourneyScreen>
  );
}
