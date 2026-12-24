import Link from "next/link";
import { HOME_COPY } from "@/features/home/copy";
import type { StartStop } from "@/features/home/useStartPost";
import { JOURNEY_ALERT, JOURNEY_LINK } from "@/features/layout/styles";

/** Above the button when a post didn't start: the browser refused, or it would replace one half done. */
export function StartStopNote({ stop, onReplace }: { stop: StartStop | null; onReplace: () => void }) {
  if (!stop) return null;
  if (stop.kind === "notKept") {
    return (
      <p role="alert" className={`mb-4 ${JOURNEY_ALERT}`}>
        {HOME_COPY.draftRefused}{" "}
        <Link href="/try" className="underline underline-offset-4">
          {HOME_COPY.draftOpenEditor}
        </Link>
      </p>
    );
  }
  return (
    <div className="mb-2">
      <p role="alert" className={`break-words ${JOURNEY_ALERT}`}>
        {HOME_COPY.halfDone.line(stop.start)}
      </p>
      <div className="flex gap-6">
        <Link href="/try" className={JOURNEY_LINK}>
          {HOME_COPY.halfDone.finish}
        </Link>
        <button type="button" onClick={onReplace} className={JOURNEY_LINK}>
          {HOME_COPY.halfDone.replace}
        </button>
      </div>
    </div>
  );
}
