import { penFont } from "@/features/roast/fonts";

interface PenScoreProps {
  score: number;
  verdict: string;
}

/** A loose, overshooting loop, like a circle an editor scrawls around a number. */
const LOOP_PATH =
  "M120 20 C86 4 26 14 14 60 C4 102 50 134 98 126 C144 118 162 76 142 42 C128 20 98 10 66 16";

/** The score inside a hand-drawn red circle, with the verdict written underneath. */
export function PenScore({ score, verdict }: PenScoreProps) {
  return (
    <div className="flex flex-col items-start" role="img" aria-label={`Slop score ${score} out of 100: ${verdict}`}>
      <div className="relative h-[140px] w-[170px]">
        <svg viewBox="0 0 170 140" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path
            d={LOOP_PATH}
            pathLength={1}
            fill="none"
            stroke="var(--pen-red)"
            strokeWidth={3}
            strokeLinecap="round"
            className="pen-draw"
          />
        </svg>
        <span
          aria-hidden="true"
          className={`${penFont.className} absolute inset-0 flex items-center justify-center text-[76px] leading-none text-[var(--pen-red)]`}
        >
          {score}
        </span>
      </div>
      <p aria-hidden="true" className={`${penFont.className} -mt-1 pl-3 text-[32px] leading-none text-[var(--pen-red)]`}>
        {verdict}
      </p>
    </div>
  );
}
