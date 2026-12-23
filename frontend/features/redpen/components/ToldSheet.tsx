import type { ReactNode } from "react";
import type { FixQuestion } from "@/lib/fix/schema";
import { STEP_COPY } from "@/features/redpen/copy";

interface ToldSheetProps {
  /** Shown above the rows, when the screen's own title doesn't already say what this is. */
  title?: string;
  draft: string;
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  /** Only the person's words are drawn; what we asked stays for screen readers. */
  wordsOnly?: boolean;
}

/** One thing the person gave us: what we asked in pencil, their words under it. */
function Given({ label, wordsOnly, children }: { label: string; wordsOnly: boolean; children: ReactNode }) {
  return (
    <div className="relative border-t border-[var(--hairline)] py-4 first:border-t-0">
      <dt className={wordsOnly ? "sr-only" : "text-muted-foreground"}>{label}</dt>
      <dd className="mt-0.5 line-clamp-4 break-words text-lg font-bold leading-snug text-foreground sm:text-xl">{children}</dd>
    </div>
  );
}

/** Everything the person told us, draft first, on one sheet (spec 038, canvas rows 10, 13, 14, 17 and 18). Unanswered questions are left out. */
export function ToldSheet({ title, draft, questions, answers, wordsOnly = false }: ToldSheetProps) {
  const given = questions.filter((question) => (answers[question.id] ?? "").trim() !== "");
  return (
    <section className="mt-8 max-w-[760px] border border-foreground bg-[var(--sheet)] px-5 py-1 sm:px-7">
      {title && <h2 className="pt-3 text-muted-foreground">{title}</h2>}
      <dl>
        <Given label={STEP_COPY.back.draftSaid} wordsOnly={wordsOnly}>{draft}</Given>
        {given.map((question) => (
          <Given key={question.id} label={question.ask} wordsOnly={wordsOnly}>
            {answers[question.id]}
          </Given>
        ))}
      </dl>
    </section>
  );
}
