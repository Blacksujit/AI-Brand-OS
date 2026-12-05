"use client";

import { useState, type FormEvent } from "react";
import { VOICE_LIMITS, type VoiceProfile } from "@/lib/voice/fingerprint";
import { voiceProblemMessage, VOICE_COPY, type VoiceSaveProblem } from "@/features/voice/copy";
import { OUTLINE_BUTTON, SOLID_BUTTON, TEXT_LINK } from "@/features/redpen/ui";

interface VoiceSheetProps {
  profile: VoiceProfile | null;
  maxPosts: number;
  onSave: (posts: readonly string[]) => VoiceSaveProblem | null;
  onRemove: () => void;
  /** Shown when a profile exists but the current rewrite was not written with it. */
  onRewriteInVoice?: () => void;
  busy: boolean;
}

const START_POSTS = VOICE_LIMITS.freePosts;

function emptyDrafts(maxPosts: number): string[] {
  return Array.from({ length: Math.min(START_POSTS, maxPosts) }, () => "");
}

/** "Make it sound like you": collects the author's own posts, then shows the saved profile. Spec 05 §6.1. */
export function VoiceSheet({ profile, maxPosts, onSave, onRemove, onRewriteInVoice, busy }: VoiceSheetProps) {
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState<string[]>(() => emptyDrafts(maxPosts));
  const [problem, setProblem] = useState<VoiceSaveProblem | null>(null);
  const showForm = !profile || editing;

  function startEditing(): void {
    if (!profile) return;
    setDrafts([...profile.exemplars]);
    setProblem(null);
    setEditing(true);
  }

  function cancelEditing(): void {
    setEditing(false);
    setProblem(null);
  }

  function setDraft(index: number, text: string): void {
    setDrafts((current) => current.map((draft, i) => (i === index ? text : draft)));
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const result = onSave(drafts);
    setProblem(result);
    if (result === null || result === "notStored") setEditing(false);
  }

  function remove(): void {
    onRemove();
    setDrafts(emptyDrafts(maxPosts));
    setProblem(null);
    setEditing(false);
  }

  const problemNote = problem && (
    <p role="alert" className="mt-4 text-sm text-[var(--pen-red)]">
      {voiceProblemMessage(problem, maxPosts)}
    </p>
  );

  return (
    <div className="max-w-3xl border border-foreground bg-[var(--paper-sheet)] p-6 sm:p-8">
      <h3 className="text-2xl font-extrabold text-foreground">
        {showForm ? VOICE_COPY.title : VOICE_COPY.savedTitle}
      </h3>

      {showForm ? (
        <form onSubmit={submit}>
          <p className="mt-2 max-w-[60ch] text-muted-foreground">{VOICE_COPY.body}</p>
          <ol className="mt-6 space-y-5">
            {drafts.map((draft, index) => (
              <li key={index}>
                <label htmlFor={`voice-post-${index}`} className="text-sm text-muted-foreground">
                  {VOICE_COPY.postLabel(index)}
                </label>
                <textarea
                  id={`voice-post-${index}`}
                  value={draft}
                  onChange={(event) => setDraft(index, event.target.value)}
                  maxLength={VOICE_LIMITS.postMax}
                  rows={4}
                  placeholder={VOICE_COPY.placeholder}
                  className="ruled-sheet mt-1 block w-full resize-y px-4 py-3 text-[16px] text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pen-red)] focus-visible:ring-offset-2"
                />
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {drafts.length < maxPosts && (
              <button type="button" onClick={() => setDrafts([...drafts, ""])} className={TEXT_LINK}>
                {VOICE_COPY.addPost}
              </button>
            )}
            {maxPosts < VOICE_LIMITS.proPosts && drafts.length >= maxPosts && (
              <p className="text-sm text-muted-foreground">{VOICE_COPY.proNote}</p>
            )}
          </div>
          {problemNote}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button type="submit" disabled={busy} className={`${SOLID_BUTTON} text-lg`}>
              {VOICE_COPY.save}
            </button>
            {editing && (
              <button type="button" onClick={cancelEditing} className={TEXT_LINK}>
                {VOICE_COPY.cancel}
              </button>
            )}
          </div>
        </form>
      ) : (
        <div>
          <p className="mt-2 text-muted-foreground">
            {VOICE_COPY.summary(profile.exemplars.length, Math.round(profile.stats.avgSentenceWords))}
          </p>
          {profile.stats.signatureWords.length > 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              {VOICE_COPY.signatureLabel}{" "}
              <span className="text-foreground">{profile.stats.signatureWords.join(", ")}</span>
            </p>
          )}
          {problemNote}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            {onRewriteInVoice && (
              <button type="button" onClick={onRewriteInVoice} disabled={busy} className={`${SOLID_BUTTON} text-lg`}>
                {VOICE_COPY.rewriteInVoice}
              </button>
            )}
            <button type="button" onClick={startEditing} disabled={busy} className={OUTLINE_BUTTON}>
              {VOICE_COPY.edit}
            </button>
            <button type="button" onClick={remove} disabled={busy} className={TEXT_LINK}>
              {VOICE_COPY.remove}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
