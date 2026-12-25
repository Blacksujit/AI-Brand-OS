import type { ScoredRoastResponse } from "@/lib/roast/schema";
import { JourneySection } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_HELP, JOURNEY_LINK } from "@/features/layout/styles";
import { FallingPost } from "@/features/roast/components/FallingPost";
import { MarkedPost } from "@/features/roast/components/MarkedPost";
import { ROASTER_COPY } from "@/features/roast/copy";

interface RoastSheetProps {
  result: ScoredRoastResponse;
  /** The post exactly as it was roasted. */
  post: string;
  /** What to strike, from the word checks and the editor together. */
  phrases: readonly string[];
  /** Asks the model again. Shown only when the result is rules-only and asking again can work. */
  onRetry: () => void;
  retrying: boolean;
}

/** The marked-up post, then the same post in plain words. */
export function RoastSheet({ result, post, phrases, onRetry, retrying }: RoastSheetProps) {
  const { translation } = result.roast;
  return (
    <>
      {phrases.length > 0 ? <FallingPost text={post} phrases={phrases} /> : <MarkedPost text={post} phrases={phrases} />}
      {phrases.length === 0 && result.score > 0 && <p className={JOURNEY_HELP}>{ROASTER_COPY.noMarks}</p>}
      {result.source !== "ai" && (
        <div role="status" className="mt-4 flex flex-wrap items-center gap-x-4 text-base text-muted-foreground">
          <p>{result.retryable ? ROASTER_COPY.quickCheckBusy : ROASTER_COPY.quickCheck}</p>
          {result.retryable && (
            <button type="button" onClick={onRetry} disabled={retrying} className={JOURNEY_LINK}>
              {ROASTER_COPY.retry}
            </button>
          )}
        </div>
      )}
      {translation && (
        <JourneySection title={ROASTER_COPY.translationLabel}>
          <p className="break-words text-2xl leading-8">{translation}</p>
        </JourneySection>
      )}
    </>
  );
}
