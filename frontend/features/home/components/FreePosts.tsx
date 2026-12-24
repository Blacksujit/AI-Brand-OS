import { PenBoxes } from "@/features/home/components/PenBoxes";
import { freePostsLine, marginOf } from "@/features/home/copy";
import type { FixAllowanceResponse } from "@/lib/fix/schema";

interface FreePostsProps {
  /** undefined = still reading; null = could not be read. */
  allowance: FixAllowanceResponse | null | undefined;
}

/** The free posts as pen boxes. Nothing for Pro, an ended code or an unread count: no number is guessed. */
export function FreePosts({ allowance }: FreePostsProps) {
  const margin = marginOf(allowance);
  // Holds the row's place, so the button doesn't move under a finger when the count arrives.
  if (margin.kind === "loading") return <div className="mt-6 min-h-[48px]" />;
  if (margin.kind !== "free" || allowance?.plan !== "free") return null;
  const line = freePostsLine(allowance.remaining, allowance.limit);
  return (
    <div className="mt-6 flex min-h-[48px] items-center gap-4">
      <PenBoxes margin={margin} small />
      <p className="leading-snug text-foreground">
        <strong className="block">{line.count}</strong>
        {line.note && <span className="text-muted-foreground">{line.note}</span>}
      </p>
    </div>
  );
}
