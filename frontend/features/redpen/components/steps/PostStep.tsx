"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { scoreBand } from "@/lib/roast/band";
import { cutLine } from "@/lib/sources/openLines";
import { postLines, sourceCards } from "@/lib/sources/postLines";
import { VOICE_STOPWORDS } from "@/lib/voice/stopwords";
import type { FlowRewrite } from "@/lib/flow/types";
import type { AskedAnswer, Fact } from "@/lib/vault/vault";
import { JourneyScreen, JourneySection } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_HELP, JOURNEY_LINK, JOURNEY_SMALL } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { PenScore } from "@/features/roast/components/PenScore";
import { ShareBar } from "@/features/roast/components/ShareBar";
import { shareUrl } from "@/features/roast/api";
import { fixShareText, shareText } from "@/lib/roast/share";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { ChannelVersions } from "@/features/redpen/components/ChannelVersions";
import { BetaNote } from "@/features/redpen/components/BetaNote";
import { PostDock } from "@/features/redpen/components/steps/PostDock";
import { SourceThreads } from "@/features/sources/components/SourceThreads";
import { KeepFacts } from "@/features/vault/components/KeepFacts";
import type { VaultSaveCounts } from "@/features/vault/useFactVault";
import { useFirstName } from "@/features/auth/useFirstName";
import { freePostsLine, marginOf } from "@/features/home/copy";
import { PenBoxes } from "@/features/home/components/PenBoxes";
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
  /** The post is out, or copied: on to what comes next. */
  onDone: () => void;
}

const MIN_ROWS = 8;
const CHARS_PER_ROW = 70;

function rowsFor(text: string): number {
  const wrapped = text.split("\n").reduce((rows, line) => rows + Math.max(1, Math.ceil(line.length / CHARS_PER_ROW)), 0);
  return Math.max(MIN_ROWS, wrapped + 1);
}

/** The finished post (spec 038, canvas row 15): each line tied to what the person said, and a way out for one that isn't. */
export function PostStep(props: PostStepProps) {
  const { headingRef, rewrite, draft, free, onEdit, onLockedTap, paywall, answers, facts, notice, tools, onKeep, storageRefused, scoreShare, onStartOver, onDone } = props;
  const { result, text, paid } = rewrite;
  const copy = STEP_COPY.post;
  const desk = useDesk();
  const [toolsOpen, setToolsOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [origin, setOrigin] = useState("");
  const person = useFirstName();
  /** Takes focus when the text box closes, or when a cut line's button goes away. */
  const stageRef = useRef<HTMLDivElement>(null);
  const [threadsDrawn, setThreadsDrawn] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  // The panel opens under everything else, out of the window: without this the tap looks dead.
  useEffect(() => {
    if (!toolsOpen) return;
    toolsRef.current?.focus({ preventScroll: true });
    toolsRef.current?.scrollIntoView({ block: "start" });
  }, [toolsOpen]);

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
    // The dock's "Edit the text" works from anywhere on the page, so the text may be above the window.
    const stage = stageRef.current;
    if (stage && stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: "start" });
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

  const dock = (
    <PostDock
      text={text}
      toFix={toFix}
      names={result.names}
      editing={showEditor}
      onToggleEdit={lines.length > 0 ? () => setEditing((now) => !now) : undefined}
      onPosted={onDone}
    />
  );
  const hint = toFix > 0 ? copy.noSource(toFix) : cards.length > 0 && !showEditor ? (desk ? copy.follow : copy.followPhone) : null;

  return (
    <JourneyScreen
      headingRef={headingRef}
      note={copy.praise(person?.firstName ?? null)}
      title={first ? copy.firstTitle : copy.title}
      // The bird stands at the right of it on phones; on a desk this sits over the cards.
      perch={
        <p aria-live="polite" className="max-w-[calc(100%-112px)] text-base leading-6 text-muted-foreground md:max-w-[340px] desk:mb-6 desk:w-[400px] desk:max-w-none desk:text-lg desk:leading-6">
          {hint}
        </p>
      }
      dock={!desk && dock}
    >
      {/* The scroll margin keeps a focused line or card above the dock. */}
      <div ref={stageRef} tabIndex={-1} className="scroll-mt-6 focus:outline-none [&_button]:scroll-mb-48">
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
            className="ruled-sheet block w-full resize-y p-4 text-lg text-foreground desk:max-w-[700px] desk:px-8"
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
      {/* Under a post of any length the button stays in the window. */}
      {desk && <div className="sticky bottom-0 z-10 mt-4 bg-background py-4">{dock}</div>}
      <p className={`${JOURNEY_HELP} desk:mt-0`}>
        {REDPEN_COPY.postNote}
        {result.voiced && ` ${REDPEN_COPY.voicedNote(result.baseline)}`}
      </p>
      {notice}

      <div className="desk:mt-6 desk:grid desk:grid-cols-[minmax(0,752fr)_minmax(0,400fr)] desk:items-start desk:gap-12">
        <div>
          {given > 0 && <KeepFacts count={given} onSave={onKeep} storageRefused={storageRefused} hasDesk={person?.signedIn ?? false} />}
          <ChannelVersions versions={result.versions} locked={result.locked} onLockedTap={onLockedTap} paywall={paywall} />
        </div>
        <div>
          {result.after !== null && (
            <JourneySection title={REDPEN_COPY.scoreLabel}>
              <PenScore score={result.after} verdict={scoreBand(result.after).title} />
            </JourneySection>
          )}
          {share && (
            <JourneySection title={beforeAfter ? copy.shareBefore : copy.shareScore}>
              <ShareBar text={share.text} url={shareUrl(origin, share.token)} />
            </JourneySection>
          )}
          {paid ? (
            <p className={`mt-6 ${JOURNEY_SMALL}`}>{REDPEN_COPY.remaining(result.remaining, true)}</p>
          ) : (
            margin.kind === "free" && (
              <div className="mt-6 flex items-center gap-4">
                <PenBoxes margin={margin} small />
                <div>
                  <p className="font-bold">{left.count}</p>
                  {left.note && <p className="text-muted-foreground">{left.note}</p>}
                </div>
              </div>
            )
          )}
          <div className="mt-6 flex flex-col items-start">
            <button type="button" onClick={onDone} className={JOURNEY_LINK}>
              {copy.done}
            </button>
            <Link href="/brief" className={`${JOURNEY_LINK} !whitespace-normal`}>
              {copy.briefLink}
            </Link>
            <button type="button" aria-expanded={toolsOpen} onClick={() => setToolsOpen((open) => !open)} className={JOURNEY_LINK}>
              {copy.savedTools}
            </button>
            <button type="button" onClick={onStartOver} className={JOURNEY_LINK}>
              {copy.startOver}
            </button>
          </div>
          <BetaNote supportEmail={siteConfig.supportEmail} />
        </div>
      </div>
      {toolsOpen && (
        <div ref={toolsRef} tabIndex={-1} className="mb-6 mt-6 scroll-mt-6 space-y-12 focus:outline-none">
          {tools}
        </div>
      )}
    </JourneyScreen>
  );
}
