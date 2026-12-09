import type { ReactNode } from "react";
import { scoreBand } from "@/lib/roast/band";
import { mergePhrases } from "@/lib/judge/merge";
import { markablePhrases } from "@/lib/roast/markup";
import type { ScoredRoastResponse } from "@/lib/roast/schema";
import { MarkedPost } from "@/features/roast/components/MarkedPost";
import { PenScore } from "@/features/roast/components/PenScore";
import { ROASTER_COPY } from "@/features/roast/copy";
import { penFont } from "@/features/roast/fonts";

interface RoastCardProps {
  result: ScoredRoastResponse;
  /** The post exactly as it was roasted. */
  post: string;
  /** The next step, shown above the post and notes. Used at score 0, where the card alone looks like the end. */
  nextStep?: ReactNode;
  /** Asks the model again. Shown only when the result is rules-only and asking again can work. */
  onRetry?: () => void;
  retrying?: boolean;
}

/** The marked-up post: red headline, struck phrases, circled score, margin notes and the plain translation. */
export function RoastCard({ result, post, nextStep, onRetry, retrying = false }: RoastCardProps) {
  const band = scoreBand(result.score);
  const phrases = mergePhrases(markablePhrases(result.signals), result.judgeSpans ?? []);
  const { headline, lines, translation } = result.roast;

  return (
    <div>
      <h3 className={`${penFont.className} text-[34px] leading-tight text-[var(--pen)] sm:text-[42px]`}>
        &ldquo;{headline}&rdquo;
      </h3>

      {nextStep && <div className="mt-6">{nextStep}</div>}

      <div className="mt-4 grid gap-8 md:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <MarkedPost text={post} phrases={phrases} />
          {phrases.length === 0 && result.score > 0 && (
            <p className="mt-3 text-sm text-muted-foreground">{ROASTER_COPY.noMarks}</p>
          )}
        </div>

        <aside className="flex flex-col gap-5">
          <PenScore score={result.score} verdict={band.title} />
          <ul className="space-y-4">
            {lines.map((line, index) => (
              <li
                key={`${index}-${line}`}
                className={`${penFont.className} text-[24px] leading-[1.1] text-[var(--pen)]`}
              >
                {line}
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <div className="mt-10 max-w-2xl">
        {translation && (
          <>
            <p className="text-sm text-muted-foreground">{ROASTER_COPY.translationLabel}</p>
            <p className="mt-1 text-xl leading-snug text-foreground sm:text-2xl">{translation}</p>
          </>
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
      </div>
    </div>
  );
}
