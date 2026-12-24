import { SOURCES_COPY } from "@/features/sources/copy";

interface NameNoteProps {
  /** Every name in the rewrite as delivered (FR-007); the note doesn't follow later edits. */
  names: readonly string[];
}

/** "Contains a name: Ana, Brightdesk. OK to publish?" above Post. Plain text: it never blocks Post or Copy. */
export function NameNote({ names }: NameNoteProps) {
  if (names.length === 0) return null;
  return <p className="mb-3 text-base font-bold text-foreground">{SOURCES_COPY.nameNote(names)}</p>;
}
