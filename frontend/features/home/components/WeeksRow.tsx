import { PenBox } from "@/features/home/components/PenBoxes";
import { HOME_COPY } from "@/features/home/copy";
import { JOURNEY_SMALL } from "@/features/layout/styles";
import type { WeeksWritten } from "@/lib/posts/weeks";

const copy = HOME_COPY.week;

/** The weeks with a post, struck by the pen. `more`: older posts were dropped from this device. */
export function WeeksRow({ weeks, more }: { weeks: WeeksWritten; more: boolean }) {
  const written = copy.written(weeks.count, more);
  return (
    <>
      <div className="flex min-h-[44px] items-center justify-between gap-4">
        <h2 className="font-extrabold">{copy.weeks}</h2>
        <p className={JOURNEY_SMALL}>{written}</p>
      </div>
      <div role="img" aria-label={written} className="flex justify-between gap-1 desk:mt-2 desk:justify-start desk:gap-6">
        {weeks.boxes.map((box, i) => (
          <PenBox key={i} used={box === "written"} ahead={box === "ahead"} className="h-11 min-w-0 flex-[0_1_44px] desk:h-[72px] desk:flex-[0_1_72px]" />
        ))}
      </div>
    </>
  );
}
