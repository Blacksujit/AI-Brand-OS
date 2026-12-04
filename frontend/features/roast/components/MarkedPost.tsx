import { markupSegments } from "@/lib/roast/markup";

interface MarkedPostProps {
  text: string;
  /** Phrases to mark, usually `markablePhrases(signals)`. */
  phrases: readonly string[];
}

const FIRST_STRIKE_DELAY_MS = 300;
const STRIKE_STAGGER_MS = 180;

/** The visitor's post re-rendered on a ruled sheet, with slop phrases highlighted and struck in red. */
export function MarkedPost({ text, phrases }: MarkedPostProps) {
  const segments = markupSegments(text, phrases);
  let markIndex = 0;

  return (
    <div className="ruled-sheet whitespace-pre-wrap break-words px-5 py-4 text-[17px] text-foreground sm:px-7">
      {segments.map((segment, index) => {
        if (!segment.marked) return <span key={index}>{segment.text}</span>;
        const delay = FIRST_STRIKE_DELAY_MS + markIndex++ * STRIKE_STAGGER_MS;
        return (
          <mark key={index} className="pen-strike text-foreground" style={{ animationDelay: `${delay}ms` }}>
            {segment.text}
          </mark>
        );
      })}
    </div>
  );
}
