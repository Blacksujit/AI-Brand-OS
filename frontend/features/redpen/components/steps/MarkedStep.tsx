"use client";

import { useState, useEffect, type RefObject } from "react";
import type { RoastResponse } from "@/lib/roast/schema";
import { RoastCard } from "@/features/roast/components/RoastCard";
import { ShareBar } from "@/features/roast/components/ShareBar";
import { shareUrl } from "@/features/roast/api";
import { shareText } from "@/lib/roast/share";
import { STEP_COPY } from "@/features/redpen/copy";
import { INK_ALERT, LARGE_SOLID_BUTTON, STUCK_ACTION_ROW, STUCK_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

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

/** The marked draft with its score and plain translation; "Fix it" is the one primary action. */
export function MarkedStep({ headingRef, roast, post, onFix, onRetry, onBack, busy, error }: MarkedStepProps) {
  const copy = STEP_COPY.marked;
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const actions = (
    <>
      <div className={STUCK_ACTION_ROW}>
        <button type="button" onClick={onFix} disabled={busy} className={`${LARGE_SOLID_BUTTON} ${STUCK_BUTTON}`}>
          {copy.fixIt}
        </button>
        <button type="button" onClick={onBack} disabled={busy} className={`${TEXT_BUTTON} max-sm:mt-4`}>
          {copy.back}
        </button>
      </div>
      {error && (
        <p role="alert" className={`mt-4 ${INK_ALERT}`}>
          {error}
        </p>
      )}
    </>
  );

  return (
    <div>
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      <div className="mt-8">
        {roast.scored ? (
          <RoastCard key={roast.share.token ?? post} result={roast} post={post} actions={actions} onRetry={onRetry} retrying={busy} />
        ) : (
          // Not English: the plain reason instead of a false 0; questions still work (spec 002 US4).
          <>
            <p className="max-w-2xl border-l-4 border-[var(--pen)] pl-4 text-lg text-foreground">{roast.message}</p>
            {actions}
          </>
        )}
      </div>

      {roast.scored && (
        <div className="mt-10">
          <p className="mb-3 text-sm text-muted-foreground">{copy.shareScore}</p>
          <ShareBar text={shareText(roast.score, roast.roast.headline)} url={shareUrl(origin, roast.share.token)} />
        </div>
      )}
    </div>
  );
}
