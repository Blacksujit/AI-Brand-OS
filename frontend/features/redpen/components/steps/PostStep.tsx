"use client";

import { useState, useEffect, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { scoreBand } from "@/lib/roast/band";
import { cutLine, openSources } from "@/lib/sources/openLines";
import { takeOut } from "@/lib/sources/takeOut";
import type { FlowRewrite } from "@/lib/flow/types";
import type { AskedAnswer, Fact } from "@/lib/vault/vault";
import { PenScore } from "@/features/roast/components/PenScore";
import { ShareBar } from "@/features/roast/components/ShareBar";
import { shareUrl } from "@/features/roast/api";
import { fixShareText, shareText } from "@/lib/roast/share";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { OUTLINE_BUTTON, TEXT_BUTTON, TEXT_LINK } from "@/features/redpen/styles";
import { PostActions } from "@/features/redpen/components/PostActions";
import { ChannelVersions } from "@/features/redpen/components/ChannelVersions";
import { BetaNote } from "@/features/redpen/components/BetaNote";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";
import { SentenceSources } from "@/features/sources/components/SentenceSources";
import { NameNote } from "@/features/sources/components/NameNote";
import { siteConfig } from "@/lib/config/site";

interface PostStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  rewrite: FlowRewrite;
  onEdit: (text: string) => void;
  onLockedTap: () => void;
  /** The Pro panel under the locked versions, when open. */
  paywall: ReactNode;
  answers: readonly AskedAnswer[];
  facts: readonly Fact[];
  /** Shown above the post when a saved code didn't count (spec 03 F5b, F5c). */
  notice: ReactNode;
  /** The save prompt, voice and vault parts; behind the "Saved facts and voice" link. */
  tools: ReactNode;
  /** The prompt that offers to keep this post's answers, shown when there are any. */
  savePrompt: ReactNode;
  scoreShare: { score: number; headline: string; token: string | null } | null;
  onStartOver: () => void;
}

const MIN_ROWS = 8;
const CHARS_PER_ROW = 70;

function rowsFor(text: string): number {
  const wrapped = text.split("\n").reduce((rows, line) => rows + Math.max(1, Math.ceil(line.length / CHARS_PER_ROW)), 0);
  return Math.max(MIN_ROWS, wrapped + 1);
}

/** The finished post: editable, every sentence traceable, numbers we couldn't trace flagged with a way out. */
export function PostStep(props: PostStepProps) {
  const { headingRef, rewrite, onEdit, onLockedTap, paywall, answers, facts, notice, tools, savePrompt, scoreShare, onStartOver } = props;
  const { result, text, paid } = rewrite;
  const copy = STEP_COPY.post;
  const [toolsOpen, setToolsOpen] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const { items: untraced, lines: openLines } = openSources(text, result);
  const toFix = untraced.length + openLines.length;
  // The before-and-after card when the rewrite cut listed phrases; otherwise the draft's score card.
  const share =
    result.share && result.before !== null && result.after !== null
      ? { text: fixShareText(result.before, result.after, result.share.cut), token: result.share.token }
      : scoreShare
        ? { text: shareText(scoreShare.score, scoreShare.headline), token: scoreShare.token }
        : null;

  return (
    <div className="max-w-4xl">
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      {notice}
      {result.voiced && <p className="mt-3 text-sm text-muted-foreground">{REDPEN_COPY.voicedNote(result.baseline)}</p>}

      <div className="mt-8 grid gap-8 md:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <label htmlFor="fix-rewrite" className="text-sm text-muted-foreground">
            {copy.tapHint}
          </label>
          <textarea
            id="fix-rewrite"
            value={text}
            onChange={(event) => onEdit(event.target.value)}
            rows={rowsFor(text)}
            className="ruled-sheet mt-2 block w-full resize-y px-5 py-4 text-[17px] text-foreground sm:px-7"
          />
          <SentenceSources sentences={result.sentences} answers={answers} facts={facts} edited={text !== result.post} />
        </div>

        <aside className="flex flex-col gap-5">
          {result.after !== null && (
            <div>
              <span className="text-sm text-muted-foreground">
                {REDPEN_COPY.scoreLabel}
              </span>
              <PenScore score={result.after} verdict={scoreBand(result.after).title} />
            </div>
          )}
          {untraced.map((item) => (
            <div key={item}>
              <p className={`font-hand -rotate-2 text-[30px] font-bold leading-none text-[var(--pen)]`}>
                {copy.untracedTitle(item)}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{copy.untracedBody(item)}</p>
              <button type="button" onClick={() => onEdit(takeOut(text, item))} className={`${OUTLINE_BUTTON} mt-3`}>
                {copy.takeOut}
              </button>
            </div>
          ))}
          {openLines.map((line) => (
            <div key={line}>
              <p className="font-hand -rotate-2 text-[30px] font-bold leading-none text-[var(--pen)]">{copy.openLineTitle}</p>
              <p className="mt-2 break-words text-sm font-bold text-foreground">“{line}”</p>
              <p className="mt-1 text-sm text-muted-foreground">{copy.openLineBody}</p>
              <button type="button" onClick={() => onEdit(cutLine(text, line))} className={`${OUTLINE_BUTTON} mt-3`}>
                {copy.takeOut}
              </button>
            </div>
          ))}
        </aside>
      </div>

      <div className="mt-8">
        <NameNote names={result.names} />
        <PostActions text={text} large held={toFix > 0 ? copy.held(toFix) : undefined} />
        <p className="mt-2 text-sm text-muted-foreground">{REDPEN_COPY.remaining(result.remaining, paid)}</p>
        <BetaNote supportEmail={siteConfig.supportEmail} />
      </div>

      {share && (
        <div className="mt-8">
          <p className="mb-3 text-sm text-muted-foreground">{copy.shareBefore}</p>
          <ShareBar text={share.text} url={shareUrl(origin, share.token)} />
        </div>
      )}

      <ChannelVersions versions={result.versions} locked={result.locked} onLockedTap={onLockedTap} paywall={paywall} />

      {savePrompt}

      <p className="mt-6">
        <Link href="/brief" className={TEXT_LINK}>
          {copy.briefLink}
        </Link>
      </p>

      <div className="mt-10">
        <button type="button" aria-expanded={toolsOpen} onClick={() => setToolsOpen((open) => !open)} className={TEXT_BUTTON}>
          {copy.savedTools}
        </button>
        {toolsOpen && <div className="mt-6 space-y-14">{tools}</div>}
      </div>

      <button type="button" onClick={onStartOver} className={`${TEXT_BUTTON} mt-10`}>
        {copy.startOver}
      </button>
    </div>
  );
}
