"use client";

import { JourneyActions } from "@/features/layout/components/JourneyActions";
import { JOURNEY_LINK } from "@/features/layout/styles";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { LARGE_OFF_BUTTON, LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { linkedInComposeUrl, usePostCopy } from "@/features/redpen/usePostCopy";
import { SOURCES_COPY } from "@/features/sources/copy";

interface PostDockProps {
  text: string;
  /** Lines with no source. Above 0 the post button is off; copying always works. */
  toFix: number;
  /** Names in the post, to check before it goes out. */
  names: readonly string[];
  editing: boolean;
  /** Missing when there is nothing to go back to: the text box is all there is. */
  onToggleEdit?: () => void;
  /** LinkedIn was opened with the post. */
  onPosted: () => void;
}

const copy = STEP_COPY.post;
const NOTE_ID = "post-dock-note";

/** The finished post's main button, "Edit the text" and "Copy text", and what to know before pressing them. */
export function PostDock({ text, toFix, names, editing, onToggleEdit, onPosted }: PostDockProps) {
  const { copied, copy: copyText } = usePostCopy(text);
  const empty = text.trim().length === 0;
  const off = empty || toFix > 0;
  const note = toFix > 0 ? copy.held(toFix) : names.length > 0 ? SOURCES_COPY.nameNote(names) : null;
  return (
    <>
      <p id={NOTE_ID} role="status" className="break-words text-base font-bold leading-6 text-foreground desk:mb-4 desk:empty:hidden">
        {note}
      </p>
      <JourneyActions
        button={
          off ? (
            // aria-disabled, not disabled: a keyboard or screen reader can still reach it and hear why.
            <button type="button" aria-disabled="true" aria-describedby={NOTE_ID} className={`${LARGE_OFF_BUTTON} w-full desk:w-auto`}>
              {copy.postOn}
            </button>
          ) : (
            <a
              href={linkedInComposeUrl(text)}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby={NOTE_ID}
              onClick={() => {
                void copyText();
                // After the click has opened the tab: this screen, and the link with it, goes away.
                window.setTimeout(onPosted, 0);
              }}
              className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}
            >
              {copy.postOn}
            </a>
          )
        }
        links={
          <>
            {onToggleEdit && (
              <button type="button" onClick={onToggleEdit} className={JOURNEY_LINK}>
                {editing ? copy.editDone : copy.edit}
              </button>
            )}
            <button type="button" onClick={() => void copyText()} disabled={empty} className={`${JOURNEY_LINK} disabled:opacity-60`}>
              {copied ? REDPEN_COPY.copied : REDPEN_COPY.copyButton}
            </button>
          </>
        }
      />
    </>
  );
}
