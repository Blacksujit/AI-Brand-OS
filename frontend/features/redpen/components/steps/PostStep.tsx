"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { scoreBand } from "@/lib/roast/band";
import { cutLine } from "@/lib/sources/openLines";
import { postLines, sourceCards } from "@/lib/sources/postLines";
import { VOICE_STOPWORDS } from "@/lib/voice/stopwords";
import type { FlowRewrite } from "@/lib/flow/types";
import type { AskedAnswer, Fact } from "@/lib/vault/vault";
import { PenScore } from "@/features/roast/components/PenScore";
import { ShareBar } from "@/features/roast/components/ShareBar";
import { shareUrl } from "@/features/roast/api";
import { fixShareText, shareText } from "@/lib/roast/share";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { TEXT_BUTTON } from "@/features/redpen/styles";
import { PostActions } from "@/features/redpen/components/PostActions";
import { ChannelVersions } from "@/features/redpen/components/ChannelVersions";
import { BetaNote } from "@/features/redpen/components/BetaNote";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";
import { SourceThreads } from "@/features/sources/components/SourceThreads";
import { KeepFacts } from "@/features/vault/components/KeepFacts";
import type { VaultSaveCounts } from "@/features/vault/useFactVault";
import { readFirstName } from "@/features/auth/account";
import { freePostsLine, marginOf } from "@/features/home/copy";
import { PenBoxes } from "@/features/home/components/PlanMargin";
import { NameNote } from "@/features/sources/components/NameNote";
import { siteConfig } from "@/lib/config/site";

interface PostStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  rewrite: FlowRewrite;
  /** The draft this post was written from. */
  draft: string;
  /** How many free posts an account gets. */
  free: number;
  onEdit: (text: string) => void;
  onLockedTap: () => void;
  /** The Pro panel under the locked versions, when open. */
  paywall: ReactNode;
  answers: readonly AskedAnswer[];
  facts: readonly Fact[];
  /** Shown above the post when a saved code didn't count (spec 03 F5b, F5c). */
  notice: ReactNode;
  /** The voice and vault parts; behind the "Saved facts and voice" link. */
  tools: ReactNode;
  /** Keeps the answers behind this post as facts. */
  onKeep: () => VaultSaveCounts;
  storageRefused: boolean;
  scoreShare: { score: number; headline: string; token: string | null } | null;
  onStartOver: () => void;
}

const MIN_ROWS = 8;
const CHARS_PER_ROW = 70;

function rowsFor(text: string): number {
  const wrapped = text.split("\n").reduce((rows, line) => rows + Math.max(1, Math.ceil(line.length / CHARS_PER_ROW)), 0);
  return Math.max(MIN_ROWS, wrapped + 1);
}

/** The finished post (spec 038, canvas row 15): each line tied to what the person said, and a way out for one that isn't. */
export function PostStep(props: PostStepProps) {
  const { headingRef, rewrite, draft, free, onEdit, onLockedTap, paywall, answers, facts, notice, tools, onKeep, storageRefused, scoreShare, onStartOver } = props;
  const { result, text, paid } = rewrite;
  const copy = STEP_COPY.post;
  const [toolsOpen, setToolsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [origin, setOrigin] = useState("");
  const [person, setPerson] = useState<{ signedIn: boolean; firstName: string | null }>({ signedIn: false, firstName: null });
  /** Takes focus when the text box closes, or when a cut line's button goes away. */
  const stageRef = useRef<HTMLDivElement>(null);
  const [threadsDrawn, setThreadsDrawn] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let live = true;
    setOrigin(window.location.origin);
    readFirstName(fetch).then((next) => live && setPerson(next));
    return () => {
      live = false;
    };
  }, []);

  const lines = useMemo(() => postLines(text, result), [text, result]);
  const cards = useMemo(() => sourceCards(lines, { draft, answers, facts }, VOICE_STOPWORDS), [lines, draft, answers, facts]);
  const toFix = lines.filter((line) => line.flagged).length;
  // Nothing left to draw: the text box is the only way back.
  const showEditor = editing || lines.length === 0;

  // Moves focus with the swap, but not when the step opens: the heading has it then.
  const shown = useRef(showEditor);
  useEffect(() => {
    if (shown.current === showEditor) return;
    shown.current = showEditor;
    (showEditor ? editorRef : stageRef).current?.focus({ preventScroll: true });
  }, [showEditor]);

  // The before-and-after card when the rewrite cut listed phrases; otherwise the draft's score card.
  const beforeAfter = result.share && result.before !== null && result.after !== null;
  const share =
    result.share && result.before !== null && result.after !== null
      ? { text: fixShareText(result.before, result.after, result.share.cut), token: result.share.token }
      : scoreShare
        ? { text: shareText(scoreShare.score, scoreShare.headline), token: scoreShare.token }
        : null;
  const first = !paid && result.remaining === free - 1;
  const margin = marginOf({ plan: "free", remaining: result.remaining, limit: free });
  const left = freePostsLine(result.remaining, free);
  const given = answers.filter((item) => item.answer.trim() !== "").length;

  return (
    <div>
      <p className="mb-2 font-hand text-3xl font-bold text-[var(--pen)]">{copy.praise(person.firstName)}</p>
      <StepHeading headingRef={headingRef}>{first ? copy.firstTitle : copy.title}</StepHeading>
      <p aria-live="polite" className="mt-4 text-lg text-muted-foreground">
        {toFix > 0 ? (
          copy.noSource(toFix)
        ) : cards.length > 0 && !showEditor ? (
          <>
            <span className="md:hidden">{copy.followPhone}</span>
            <span className="hidden md:inline">{copy.follow}</span>
          </>
        ) : null}
      </p>
      {notice}
      {result.voiced && <p className="mt-3 text-sm text-muted-foreground">{REDPEN_COPY.voicedNote(result.baseline)}</p>}

      <div ref={stageRef} tabIndex={-1} className="mt-8 focus:outline-none">
        {showEditor ? (
          <textarea
            ref={editorRef}
            id="fix-rewrite"
            aria-label={copy.editLabel}
            value={text}
            onChange={(event) => {
              // Typing the first words again must not swap the box away.
              setEditing(true);
              onEdit(event.target.value);
            }}
            rows={rowsFor(text)}
            className="ruled-sheet block w-full max-w-[640px] resize-y px-5 py-4 text-[17px] text-foreground sm:px-7"
          />
        ) : (
          <SourceThreads
            lines={lines}
            cards={cards}
            drawn={threadsDrawn}
            onDrawn={() => setThreadsDrawn(true)}
            onCut={(line) => {
              onEdit(cutLine(text, line.text));
              stageRef.current?.focus({ preventScroll: true });
            }}
          />
        )}
      </div>

      <div className="mt-6">
        <NameNote names={result.names} />
        <PostActions text={text} large held={toFix > 0 ? copy.held(toFix) : undefined}>
          {lines.length > 0 && (
            <button type="button" onClick={() => setEditing((now) => !now)} className={TEXT_BUTTON}>
              {showEditor ? copy.editDone : copy.edit}
            </button>
          )}
          {share && (
            <button type="button" aria-expanded={shareOpen} onClick={() => setShareOpen((open) => !open)} className={TEXT_BUTTON}>
              {beforeAfter ? copy.shareBefore : copy.shareScore}
            </button>
          )}
        </PostActions>
        {share && shareOpen && (
          <div className="mt-4">
            <ShareBar text={share.text} url={shareUrl(origin, share.token)} />
          </div>
        )}
      </div>

      {given > 0 && <KeepFacts count={given} onSave={onKeep} storageRefused={storageRefused} hasDesk={person.signedIn} />}

      {paid ? (
        <p className="mt-6 text-muted-foreground">{REDPEN_COPY.remaining(result.remaining, true)}</p>
      ) : (
        margin.kind === "free" && (
          <div className="mt-6 flex items-center gap-4">
            <PenBoxes margin={margin} small />
            <div>
              <p className="font-bold text-foreground">{left.count}</p>
              {left.note && <p className="text-muted-foreground">{left.note}</p>}
            </div>
          </div>
        )
      )}
      <BetaNote supportEmail={siteConfig.supportEmail} />

      {result.after !== null && (
        <div className="mt-10">
          <span className="text-sm text-muted-foreground">{REDPEN_COPY.scoreLabel}</span>
          <PenScore score={result.after} verdict={scoreBand(result.after).title} />
        </div>
      )}

      <ChannelVersions versions={result.versions} locked={result.locked} onLockedTap={onLockedTap} paywall={paywall} />

      <div className="mt-8 flex flex-col items-start gap-y-2">
        <Link href="/brief" className={TEXT_BUTTON}>
          {copy.briefLink}
        </Link>
        <button type="button" aria-expanded={toolsOpen} onClick={() => setToolsOpen((open) => !open)} className={TEXT_BUTTON}>
          {copy.savedTools}
        </button>
        {toolsOpen && <div className="mb-6 mt-4 w-full space-y-14">{tools}</div>}
        <button type="button" onClick={onStartOver} className={TEXT_BUTTON}>
          {copy.startOver}
        </button>
      </div>
    </div>
  );
}
