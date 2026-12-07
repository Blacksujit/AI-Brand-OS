"use client";

import { useCallback, useId, useRef, useState } from "react";
import { FIX_ANSWER_MAX, type FixQuestion } from "@/lib/fix/schema";
import { isLongAnswer } from "@/lib/flow/reducer";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { LINE_INPUT } from "@/features/redpen/styles";
import { TalkButton } from "@/features/talk/components/TalkButton";
import { TALK_COPY } from "@/features/talk/copy";

interface AnswerFieldProps {
  question: FixQuestion;
  answer: string;
  onAnswer: (id: string, answer: string) => void;
  onSpokenAnswer: (id: string, text: string) => void;
  onTalking: (id: string | null) => void;
  talkDisabled: boolean;
}

const SPOKEN_ANSWER_SECONDS = 30;

/** One question's answer: typed on a line, or spoken, which opens a larger field so all of it can be checked. */
export function AnswerField({ question, answer, onAnswer, onSpokenAnswer, onTalking, talkDisabled }: AnswerFieldProps) {
  const { id, ask } = question;
  const [heard, setHeard] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const noteId = useId();
  const fieldId = `fix-answer-${id}`;
  const labelId = `${fieldId}-label`;
  const tooLong = isLongAnswer(answer);

  const onBusyChange = useCallback((talking: boolean) => onTalking(talking ? id : null), [onTalking, id]);

  function addSpoken(text: string): void {
    // The visitor has to check it, but someone typing elsewhere by now is left alone.
    const active = document.activeElement;
    const here = active === null || active === document.body || rootRef.current?.contains(active) === true;
    onSpokenAnswer(id, text);
    setHeard(true);
    if (here) requestAnimationFrame(() => fieldRef.current?.focus());
  }

  const shared = {
    id: fieldId,
    value: answer,
    placeholder: REDPEN_COPY.answerPlaceholder,
    "aria-label": `${REDPEN_COPY.answerLabel}: ${ask}`,
  };

  return (
    <div ref={rootRef}>
      <label id={labelId} htmlFor={fieldId} className="mt-2 block text-lg font-semibold text-foreground">
        {ask}
      </label>
      {heard ? (
        <>
          {/* No maxLength: over the limit it would block rewording, not only adding. */}
          <textarea
            {...shared}
            ref={fieldRef}
            rows={4}
            onChange={(event) => onAnswer(id, event.target.value)}
            aria-describedby={noteId}
            aria-invalid={tooLong || undefined}
            className={`${LINE_INPUT} mt-2 resize-y text-[17px]`}
          />
          <p id={noteId} className={`mt-2 text-sm ${tooLong ? "font-bold text-foreground" : "text-muted-foreground"}`}>
            {tooLong ? TALK_COPY.answerTooLong(answer.trim().length, FIX_ANSWER_MAX) : TALK_COPY.answerHeard}
          </p>
        </>
      ) : (
        <input
          {...shared}
          type="text"
          maxLength={FIX_ANSWER_MAX}
          onChange={(event) => onAnswer(id, event.target.value)}
          className={`${LINE_INPUT} mt-2 text-[17px]`}
        />
      )}
      <div className="mt-3">
        <TalkButton
          label={TALK_COPY.answerButton}
          maxSeconds={SPOKEN_ANSWER_SECONDS}
          onText={addSpoken}
          disabled={talkDisabled}
          describedBy={labelId}
          onBusyChange={onBusyChange}
        />
      </div>
    </div>
  );
}
