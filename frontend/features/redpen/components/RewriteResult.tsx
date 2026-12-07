"use client";

import type { ReactNode } from "react";
import { scoreBand } from "@/lib/roast/band";
import type { FixRewriteResponse } from "@/lib/fix/schema";
import { PenScore } from "@/features/roast/components/PenScore";
import { penFont } from "@/features/roast/fonts";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { PostActions } from "@/features/redpen/components/PostActions";
import { BetaNote } from "@/features/redpen/components/BetaNote";
import { ChannelVersions } from "@/features/redpen/components/ChannelVersions";
import { SentenceSources } from "@/features/sources/components/SentenceSources";
import { NameNote } from "@/features/sources/components/NameNote";
import { siteConfig } from "@/lib/config/site";
import type { AskedAnswer, Fact } from "@/lib/vault/vault";

interface RewriteResultProps {
  result: FixRewriteResponse;
  /** The editable rewrite; starts as `result.post`. */
  text: string;
  onTextChange: (text: string) => void;
  /** True when the rewrite was charged to an access code rather than the free daily limit. */
  paid: boolean;
  /** A locked X or Threads version was tapped, and the panel that tap opened. Not needed for a post written with Pro. */
  onLockedTap?: () => void;
  paywall?: ReactNode;
  /** The answers and facts sent with this rewrite, in request order, for the source chips. */
  answers: readonly AskedAnswer[];
  facts: readonly Fact[];
  /** Wording that depends on where the post came from; a rewrite's by default. */
  copy?: ResultCopy;
  /** The post was spoken, for the source chips. */
  spoken?: boolean;
}

export interface ResultCopy {
  resultTitle: string;
  checkBody: string;
  /** One line under the title. */
  resultNote?: string;
}

const REWRITE_RESULT_COPY: ResultCopy = REDPEN_COPY;
const MIN_ROWS = 8;
const CHARS_PER_ROW = 70;

function rowsFor(text: string): number {
  const wrapped = text.split("\n").reduce((rows, line) => rows + Math.max(1, Math.ceil(line.length / CHARS_PER_ROW)), 0);
  return Math.max(MIN_ROWS, wrapped + 1);
}

/**
 * Before → after score, the rewrite on an editable ruled sheet, "check these" notes, and the post actions.
 * A post written from answers or speech has no "before" (specs 004, 006). Both scores are null when the English-only score can't
 * read the post (spec 002 US4); then no score shows.
 */
export function RewriteResult({ result, text, onTextChange, paid, onLockedTap, paywall, answers, facts, copy = REWRITE_RESULT_COPY, spoken }: RewriteResultProps) {
  const { before, after } = result;

  return (
    <div>
      <h3 className="text-2xl font-extrabold text-foreground">{copy.resultTitle}</h3>
      {copy.resultNote && <p className="mt-2 text-sm text-muted-foreground">{copy.resultNote}</p>}
      {result.voiced && <p className="mt-2 text-sm text-muted-foreground">{REDPEN_COPY.voicedNote(result.baseline)}</p>}

      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <label htmlFor="fix-rewrite" className="text-sm text-muted-foreground">
            {REDPEN_COPY.editHint}
          </label>
          <textarea
            id="fix-rewrite"
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
            rows={rowsFor(text)}
            className="ruled-sheet mt-2 block w-full resize-y px-5 py-4 text-[17px] text-foreground sm:px-7"
          />
          <SentenceSources sentences={result.sentences} answers={answers} facts={facts} edited={text !== result.post} spoken={spoken} />
        </div>

        <aside className="flex flex-col gap-4">
          {before !== null && after !== null && (
            <p className="flex items-baseline gap-3 text-muted-foreground">
              <span className="text-sm">{REDPEN_COPY.beforeLabel}</span>
              <span className="pen-strike-bare text-3xl font-bold tabular-nums">{before}</span>
            </p>
          )}
          {after !== null && (
            <div>
              <span className="text-sm text-muted-foreground">
                {before === null ? REDPEN_COPY.scoreLabel : REDPEN_COPY.afterLabel}
              </span>
              <PenScore score={after} verdict={scoreBand(after).title} />
            </div>
          )}
          {result.unsupported.length > 0 && (
            <div>
              <p className={`${penFont.className} -rotate-2 text-[28px] leading-none text-[var(--pen)]`}>
                {REDPEN_COPY.checkTitle}: {result.unsupported.join(", ")}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{copy.checkBody}</p>
            </div>
          )}
        </aside>
      </div>

      <div className="mt-8">
        <NameNote names={result.names} />
        <PostActions text={text} />
        <p className="mt-2 text-sm text-muted-foreground">{REDPEN_COPY.remaining(result.remaining, paid)}</p>
        <BetaNote supportEmail={siteConfig.supportEmail} />
      </div>

      <ChannelVersions versions={result.versions} locked={result.locked} onLockedTap={onLockedTap} paywall={paywall} />
    </div>
  );
}
