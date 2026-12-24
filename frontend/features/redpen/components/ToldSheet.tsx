import type { ReactNode, RefObject } from "react";
import type { FixQuestion } from "@/lib/fix/schema";
import { JOURNEY_SHEET } from "@/features/layout/styles";
import { STEP_COPY } from "@/features/redpen/copy";

interface ToldSheetProps {
  /** Left out where only the answers matter. */
  draft?: string;
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  /** Only the person's words are drawn; what we asked stays for screen readers. */
  wordsOnly?: boolean;
  /** With `overlay`: a note in the bottom corner and the bird that writes it. Under 1200px the sheet leaves the note room; on a desk it sits beside the button. */
  sheetRef?: RefObject<HTMLDivElement | null>;
  overlay?: ReactNode;
  /** What ends the sheet: on a desk, the main button. */
  children?: ReactNode;
}

/** One thing the person gave us: what we asked in pencil, their words under it. */
function Given({ label, wordsOnly, children }: { label: string; wordsOnly: boolean; children: ReactNode }) {
  return (
    <div className="border-t border-[var(--hairline)] py-3 first:border-t-0 first:pt-0 last:pb-0">
      <dt className={wordsOnly ? "sr-only" : "break-words text-base leading-6 text-muted-foreground"}>{label}</dt>
      <dd className="line-clamp-4 break-words text-lg font-bold leading-6 text-foreground">{children}</dd>
    </div>
  );
}

/** The questions with something written under them. */
export function answered(questions: readonly FixQuestion[], answers: Readonly<Record<string, string>>): FixQuestion[] {
  return questions.filter((question) => (answers[question.id] ?? "").trim() !== "");
}

/** Everything the person told us, draft first, on one sheet (spec 038, canvas rows 10, 13, 14, 17 and 18). Unanswered questions are left out. */
export function ToldSheet({ draft, questions, answers, wordsOnly = false, sheetRef, overlay, children }: ToldSheetProps) {
  return (
    <div ref={sheetRef} className={`relative ${JOURNEY_SHEET}`}>
      <dl className={overlay ? "pb-12 desk:pb-0" : undefined}>
        {draft && (
          <Given label={STEP_COPY.back.draftSaid} wordsOnly={wordsOnly}>
            {draft}
          </Given>
        )}
        {answered(questions, answers).map((question) => (
          <Given key={question.id} label={question.ask} wordsOnly={wordsOnly}>
            {answers[question.id]}
          </Given>
        ))}
      </dl>
      {overlay}
      {children}
    </div>
  );
}
