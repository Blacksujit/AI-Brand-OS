import { scoreBand } from "@/lib/roast/band";
import type { ScoredRoastResponse } from "@/lib/roast/schema";
import { PenScore } from "@/features/roast/components/PenScore";

/** What an editor would write in the margin: a remark, the score in a circle, and why. */
export function RoastNotes({ result }: { result: ScoredRoastResponse }) {
  const { headline, lines } = result.roast;
  return (
    <div className="flex flex-col gap-4 font-hand text-[var(--pen)]">
      <p className="break-words text-[32px] font-bold leading-10">&ldquo;{headline}&rdquo;</p>
      <PenScore score={result.score} verdict={scoreBand(result.score).title} />
      <ul className="flex flex-col gap-4">
        {lines.map((line, index) => (
          <li key={`${index}-${line}`} className="break-words text-2xl font-bold leading-6">
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}
