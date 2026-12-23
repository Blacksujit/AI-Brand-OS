import type { ReactNode } from "react";
import { scoreBand } from "@/lib/roast/band";
import { mergePhrases } from "@/lib/judge/merge";
import { markablePhrases } from "@/lib/roast/markup";
import type { ScoredRoastResponse } from "@/lib/roast/schema";
import { FallingPost } from "@/features/roast/components/FallingPost";
import { MarkedPost } from "@/features/roast/components/MarkedPost";
import { PenScore } from "@/features/roast/components/PenScore";
import { ROASTER_COPY } from "@/features/roast/copy";

interface RoastCardProps {
  result: ScoredRoastResponse;
  /** The post exactly as it was roasted. */
  post: string;
  /** The buttons, right under the post and its plain translation: before the score on a phone. */
  actions: ReactNode;
  /** Asks the model again. Shown only when the result is rules-only and asking again can work. */
  onRetry?: () => void;
  retrying?: boolean;
}

/** The bird stands on the sheet's top edge. On the whole grid, so the score stays level with the sheet. */
const BIRD_ROOM = "mt-[72px] md:mt-[84px]";

/** The marked-up post first, then what to do with it; the score and margin notes sit beside it, or below on a phone. */
export function RoastCard({ result, post, actions, onRetry, retrying = false }: RoastCardProps) {
  const band = scoreBand(result.score);
  const phrases = mergePhrases(markablePhrases(result.signals), result.judgeSpans ?? []);
  const { headline, lines, translation } = result.roast;

  return (
    <div>
      <h3 className="font-hand text-[36px] font-bold leading-tight text-[var(--pen)] sm:text-[44px]">
        &ldquo;{headline}&rdquo;
      </h3>

      <div className={`${phrases.length > 0 ? BIRD_ROOM : "mt-4"} grid gap-10 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8`}>
        <div className="min-w-0 md:col-start-2">
          {phrases.length > 0 ? <FallingPost text={post} phrases={phrases} /> : <MarkedPost text={post} phrases={phrases} />}
          {phrases.length === 0 && result.score > 0 && (
            <p className="mt-3 text-sm text-muted-foreground">{ROASTER_COPY.noMarks}</p>
          )}
          {translation && (
            <div className="mt-6 max-w-2xl">
              <p className="text-sm text-muted-foreground">{ROASTER_COPY.translationLabel}</p>
              <p className="mt-1 text-xl leading-snug text-foreground sm:text-2xl">{translation}</p>
            </div>
          )}
          {result.source !== "ai" && (
            <p role="status" className="mt-4 text-sm text-muted-foreground">
              {result.retryable ? ROASTER_COPY.quickCheckBusy : ROASTER_COPY.quickCheck}
              {result.retryable && onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  disabled={retrying}
                  className="ml-2 underline underline-offset-4 disabled:opacity-60"
                >
                  {ROASTER_COPY.retry}
                </button>
              )}
            </p>
          )}
          {actions}
        </div>

        <aside className="flex flex-col gap-5 md:col-start-1 md:row-start-1">
          <PenScore score={result.score} verdict={band.title} />
          <ul className="space-y-4">
            {lines.map((line, index) => (
              <li
                key={`${index}-${line}`}
                className="font-hand text-[24px] font-bold leading-[1.1] text-[var(--pen)]"
              >
                {line}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
