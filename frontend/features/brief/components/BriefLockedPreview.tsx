"use client";

import { pickBriefQuestions } from "@/lib/brief/questions";
import { BRIEF_QUESTIONS } from "@/lib/prompts/brief";
import { BRIEF_COPY } from "@/features/brief/copy";
import { Paywall } from "@/features/redpen/components/Paywall";
import { LABEL } from "@/features/redpen/styles";

interface BriefLockedPreviewProps {
  /** Saves the code and opens the live form; the server still checks it on submit. */
  onUseCode: (code: string) => void;
}

/**
 * What /brief shows without Pro (spec 035 S2): the questions, greyed and not fillable, a sample post
 * labelled as one, and the paywall. Nobody types three answers only to be refused on submit.
 */
export function BriefLockedPreview({ onUseCode }: BriefLockedPreviewProps) {
  const copy = BRIEF_COPY.locked;
  const questions = pickBriefQuestions(BRIEF_QUESTIONS, []);
  return (
    <div className="max-w-3xl">
      <p className="text-sm text-muted-foreground">{copy.questionsLabel}</p>
      <ol className="mt-3 space-y-4 opacity-60" aria-label={copy.questionsLabel}>
        {questions.map((question) => (
          <li key={question.id}>
            <p className="text-lg font-semibold text-foreground">{question.ask}</p>
            <div aria-hidden="true" className="mt-2 h-16 border border-dashed border-muted-foreground" />
          </li>
        ))}
      </ol>

      <figure className="mt-10 border-l-4 border-muted-foreground pl-5">
        <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className={LABEL}>{copy.sampleLabel}</span>
          <span className="text-sm text-muted-foreground">{copy.sampleNote}</span>
        </figcaption>
        <p className="mt-4 whitespace-pre-line text-[17px] text-foreground">{copy.samplePost}</p>
      </figure>

      <div className="mt-10">
        <Paywall initialCode="" onUseCode={onUseCode} busy={false} error={null} copy={BRIEF_COPY.paywall} autoFocus={false} />
      </div>
    </div>
  );
}
