"use client";

import type { ReactNode } from "react";
import type { SentenceAttribution, SourceRef } from "@/lib/sources/attribute";
import type { AskedAnswer, Fact } from "@/lib/vault/vault";
import { SOURCES_COPY } from "@/features/sources/copy";

interface SentenceSourcesProps {
  sentences: readonly SentenceAttribution[];
  /** The answers sent with this rewrite, in request order: answer chips show their question. */
  answers: readonly AskedAnswer[];
  /** The facts sent with this rewrite, in request order: fact chips show their date. */
  facts: readonly Fact[];
  /** True once the author has changed the rewrite (FR-009). */
  edited: boolean;
  /** The post was spoken, so its chips say so (spec 006 ADR-003). */
  spoken?: boolean;
}

interface SourceProps {
  answers: readonly AskedAnswer[];
  facts: readonly Fact[];
  spoken: boolean;
}

const CHIP = "inline-block rounded-[4px] border border-muted-foreground px-2 py-1 text-xs text-muted-foreground";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The sentence with each unsourced number or name underlined in red, as written. */
function withMarks(text: string, marks: readonly string[]): ReactNode {
  const wanted = marks.filter((mark) => mark.length > 0);
  if (wanted.length === 0) return text;
  // Whole tokens only: the "4" in "14" is not the unsourced "4".
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${wanted.map(escapeRegExp).join("|")})(?![\\p{L}\\p{N}])`, "gu");
  return text.split(pattern).map((part, i) =>
    wanted.includes(part) ? (
      <span key={i} className="underline decoration-[var(--pen)] decoration-2 underline-offset-4">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

function SourceChip({ source, answers, facts, spoken }: SourceProps & { source: SourceRef }) {
  if (source.kind === "fact") return <span className={CHIP}>{SOURCES_COPY.chip(source, { givenAt: facts[source.index]?.givenAt })}</span>;
  const question = source.kind === "answer" ? answers[source.index]?.ask : undefined;
  if (!question) return <span className={CHIP}>{SOURCES_COPY.chip(source, { spoken })}</span>;
  const asked = SOURCES_COPY.asked(question);
  return (
    <details className="inline-block align-top">
      <summary
        title={asked}
        className={`${CHIP} cursor-pointer list-none hover:border-foreground hover:text-foreground [&::-webkit-details-marker]:hidden`}
      >
        {SOURCES_COPY.chip(source)}
      </summary>
      <p className="mt-1 max-w-md text-xs text-muted-foreground">{asked}</p>
    </details>
  );
}

function SentenceRow({ sentence, answers, facts, spoken }: SourceProps & { sentence: SentenceAttribution }) {
  if (sentence.status === "linking") return <li className="text-sm text-foreground">{sentence.text}</li>;
  if (sentence.status === "unsourced") {
    const closest = sentence.sources.map((source) => SOURCES_COPY.chip(source, { spoken }));
    return (
      <li className="text-sm text-foreground" title={closest.length > 0 ? SOURCES_COPY.closest(closest) : undefined}>
        <span>{withMarks(sentence.text, sentence.unsourced)}</span>{" "}
        <span className="text-xs font-bold text-[var(--pen)]">{SOURCES_COPY.unsourced}</span>
      </li>
    );
  }
  return (
    <li className="text-sm text-foreground">
      <span>{sentence.text}</span>{" "}
      <span className="inline-flex flex-wrap gap-1.5 align-top">
        {sentence.sources.map((source) => (
          <SourceChip key={`${source.kind}-${source.kind === "post" ? 0 : source.index}`} source={source} answers={answers} facts={facts} spoken={spoken} />
        ))}
      </span>
    </li>
  );
}

/**
 * Every sentence of the delivered rewrite with where it came from (ADR-006): chips for sourced
 * sentences, a red mark for unsourced ones, plain text for linking ones, and a one-line summary.
 */
export function SentenceSources({ sentences, answers, facts, edited, spoken = false }: SentenceSourcesProps) {
  if (sentences.length === 0) return null;
  const toCheck = sentences.filter((s) => s.status === "unsourced").length;

  return (
    <section aria-label={SOURCES_COPY.listLabel} className="mt-4">
      <p className={`text-sm font-bold ${toCheck > 0 ? "text-[var(--pen)]" : "text-foreground"}`}>
        {SOURCES_COPY.summary(toCheck)}
      </p>
      {edited && <p className="mt-1 text-sm text-muted-foreground">{SOURCES_COPY.edited}</p>}
      <ol className="mt-3 flex flex-col gap-2 break-words">
        {sentences.map((sentence, i) => (
          <SentenceRow key={i} sentence={sentence} answers={answers} facts={facts} spoken={spoken} />
        ))}
      </ol>
    </section>
  );
}
