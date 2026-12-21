import Link from "next/link";
import { HOME_COPY, type Margin } from "@/features/home/copy";
import { PenBoxes } from "@/features/home/components/PlanMargin";
import { LARGE_SOLID_BUTTON, STEP_HEADING } from "@/features/redpen/styles";

const copy = HOME_COPY.firstRun;

interface FirstRunProps {
  greeting: string | null;
  margin: Margin;
}

/** The first visit, before any post or fact exists: three steps and one button (spec 036 S4). */
export function FirstRun({ greeting, margin }: FirstRunProps) {
  return (
    <div className="max-w-3xl">
      {greeting && <p className="font-hand text-3xl text-[var(--pen)]">{greeting}</p>}
      <h1 className={`mt-2 font-display uppercase ${STEP_HEADING} text-[44px] leading-[0.95] sm:text-[64px]`}>{copy.title}</h1>
      <ol className="mt-10 space-y-6">
        {copy.steps.map((step, i) => (
          <li key={step.title} className="flex gap-5">
            <span aria-hidden="true" className="w-7 shrink-0 font-display text-4xl leading-none text-[var(--pen)]">
              {i + 1}
            </span>
            <div>
              <p className="text-lg font-bold text-foreground">{step.title}</p>
              <p className="mt-0.5 text-muted-foreground">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
        <Link href="/try" className={`${LARGE_SOLID_BUTTON} w-full sm:w-auto`}>
          {copy.button}
        </Link>
        {margin.kind === "free" && (
          <div className="flex items-center gap-3">
            <PenBoxes margin={margin} small />
            <span className="text-sm text-muted-foreground">{margin.summary}</span>
          </div>
        )}
      </div>
    </div>
  );
}
