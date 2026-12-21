"use client";

import { useState } from "react";
import { firstLine, HOME_COPY, voiceLines } from "@/features/home/copy";
import { recentPostMeta } from "@/features/posts/copy";
import { OUTLINE_BUTTON } from "@/features/redpen/styles";
import type { RecentPost } from "@/lib/posts/recent";
import type { Fact } from "@/lib/vault/vault";
import type { VoiceProfile } from "@/lib/voice/fingerprint";

const copy = HOME_COPY.desk;
const COLUMN_TITLE = "font-hand text-[26px] leading-tight text-[var(--pen)]";
const LATEST_FACTS = 3;

type CopyState = "idle" | "copied" | "failed";

function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<CopyState>("idle");

  async function copyPost(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <button type="button" onClick={copyPost} className={`${OUTLINE_BUTTON} shrink-0`} aria-live="polite">
      {state === "copied" ? copy.copied : state === "failed" ? copy.copyFailed : copy.copy}
    </button>
  );
}

function RecentColumn({ posts }: { posts: RecentPost[] }) {
  return (
    <section aria-labelledby="desk-recent" className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="desk-recent" className={COLUMN_TITLE}>
          {copy.recent}
        </h3>
        <span className="text-xs text-muted-foreground">{copy.onDevice}</span>
      </div>
      {posts.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{copy.recentEmpty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {posts.map((post) => (
            <li key={post.id} className="flex items-start gap-4 py-4">
              <div className="min-w-0 flex-1">
                <p className="break-words font-bold text-foreground">{firstLine(post.post)}</p>
                <p className="mt-1 text-sm text-muted-foreground">{recentPostMeta(post)}</p>
              </div>
              <CopyButton text={post.post} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FactsColumn({ facts }: { facts: Fact[] }) {
  return (
    <section aria-labelledby="desk-facts" className="min-w-0">
      <h3 id="desk-facts" className={COLUMN_TITLE}>
        {copy.facts}
      </h3>
      {facts.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{copy.factsEmpty}</p>
      ) : (
        <>
          <p className="mt-3 font-bold text-foreground">{copy.factCount(facts.length)}</p>
          <ul className="mt-2 space-y-1.5">
            {facts.slice(0, LATEST_FACTS).map((fact) => (
              <li key={fact.id} className="break-words font-hand text-xl leading-snug text-foreground">
                {fact.text}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">{copy.factsNote}</p>
        </>
      )}
    </section>
  );
}

function VoiceColumn({ profile }: { profile: VoiceProfile | null }) {
  const lines = voiceLines(profile);
  return (
    <section aria-labelledby="desk-voice" className="min-w-0">
      <h3 id="desk-voice" className={COLUMN_TITLE}>
        {copy.voice}
      </h3>
      {lines.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{copy.voiceEmpty}</p>
      ) : (
        <ul className="mt-3 space-y-1 text-foreground">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface DeskProps {
  /** False until this device's posts and facts have been read. */
  loaded: boolean;
  posts: RecentPost[];
  facts: Fact[];
  voice: VoiceProfile | null;
}

/** What is already on this device: recent posts, saved facts, the learned voice (spec 036 S4). */
export function Desk({ loaded, posts, facts, voice }: DeskProps) {
  return (
    <section aria-labelledby="desk-title" className="mt-20">
      <h2 id="desk-title" className="font-display text-3xl uppercase text-foreground">
        {copy.title}
      </h2>
      {!loaded ? (
        <p className="mt-6 text-muted-foreground">{copy.loading}</p>
      ) : (
        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <RecentColumn posts={posts} />
          <FactsColumn facts={facts} />
          <VoiceColumn profile={voice} />
        </div>
      )}
    </section>
  );
}
