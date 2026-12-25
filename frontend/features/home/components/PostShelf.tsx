"use client";

import { useState } from "react";
import { firstLine, HOME_COPY, voiceLines } from "@/features/home/copy";
import { recentPostMeta } from "@/features/posts/copy";
import { JourneySection } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_LINK, JOURNEY_SHEET, JOURNEY_SMALL } from "@/features/layout/styles";
import type { RecentPost } from "@/lib/posts/recent";
import type { VoiceProfile } from "@/lib/voice/fingerprint";

const copy = HOME_COPY.shelf;

function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copyPost(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <button type="button" onClick={copyPost} className={`${JOURNEY_LINK} shrink-0`} aria-live="polite">
      {state === "copied" ? copy.copied : state === "failed" ? copy.copyFailed : copy.copy}
    </button>
  );
}

function PostText({ post }: { post: RecentPost }) {
  return (
    <div className="min-w-0">
      <p className="break-words font-bold text-foreground">{firstLine(post.post)}</p>
      <p className={`mt-1 ${JOURNEY_SMALL}`}>{recentPostMeta(post)}</p>
    </div>
  );
}

interface PostsProps {
  /** Newest first. */
  posts: readonly RecentPost[];
}

/** One post a row, each with its own copy button. */
export function PostRows({ posts }: PostsProps) {
  return (
    <ul className="divide-y divide-[var(--hairline)]">
      {posts.map((post) => (
        <li key={post.id} className="flex items-start justify-between gap-4 py-4 desk:items-center">
          <PostText post={post} />
          <CopyButton text={post.post} />
        </li>
      ))}
    </ul>
  );
}

function EarlierPosts({ posts }: PostsProps) {
  if (posts.length === 0) return null;
  return (
    <details className="mt-2">
      <summary className={`${JOURNEY_LINK} cursor-pointer`}>{copy.earlier(posts.length)}</summary>
      <PostRows posts={posts} />
    </details>
  );
}

/** What is already on this device, under the desk: the last post, earlier ones on request. */
export function PostShelf({ posts }: PostsProps) {
  const [last, ...earlier] = posts;
  if (!last) return null;
  return (
    <>
      <JourneySection title={copy.lastPost} action={<CopyButton text={last.post} />}>
        <div className={JOURNEY_SHEET}>
          <PostText post={last} />
        </div>
      </JourneySection>
      <EarlierPosts posts={earlier} />
    </>
  );
}

/** Rows shown before the rest folds away. */
const ROWS = 4;

/** The same posts where there is room for a list. */
export function PostList({ posts }: PostsProps) {
  if (posts.length === 0) return null;
  return (
    <JourneySection title={copy.posts}>
      <PostRows posts={posts.slice(0, ROWS)} />
      <EarlierPosts posts={posts.slice(ROWS)} />
    </JourneySection>
  );
}

/** What was learned about how the author writes. */
export function VoiceLine({ voice }: { voice: VoiceProfile | null }) {
  const lines = voiceLines(voice);
  if (lines.length === 0) return null;
  return (
    <JourneySection title={copy.voice}>
      <p className="text-muted-foreground">{lines.join(" · ")}</p>
    </JourneySection>
  );
}
