"use client";

import { useState } from "react";
import { firstLine, HOME_COPY, voiceLines } from "@/features/home/copy";
import { recentPostMeta } from "@/features/posts/copy";
import { OUTLINE_BUTTON } from "@/features/redpen/styles";
import type { RecentPost } from "@/lib/posts/recent";
import type { VoiceProfile } from "@/lib/voice/fingerprint";

const copy = HOME_COPY.shelf;
const PENCIL = "text-muted-foreground";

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
    <button type="button" onClick={copyPost} className={`${OUTLINE_BUTTON} shrink-0`} aria-live="polite">
      {state === "copied" ? copy.copied : state === "failed" ? copy.copyFailed : copy.copy}
    </button>
  );
}

function PostRow({ post }: { post: RecentPost }) {
  return (
    <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
      <div className="min-w-0">
        <p className="break-words text-lg font-bold text-foreground">{firstLine(post.post)}</p>
        <p className={`mt-0.5 text-sm ${PENCIL}`}>{recentPostMeta(post)}</p>
      </div>
      <CopyButton text={post.post} />
    </div>
  );
}

interface PostShelfProps {
  /** Newest first. */
  posts: readonly RecentPost[];
  voice: VoiceProfile | null;
}

/** What is already on this device, under the desk: the last post, earlier ones on request, the learned voice. */
export function PostShelf({ posts, voice }: PostShelfProps) {
  const [last, ...earlier] = posts;
  const lines = voiceLines(voice);
  if (!last && lines.length === 0) return null;
  return (
    <div className="mt-8 space-y-5 border-t border-[var(--hairline)] pt-5">
      {last && (
        <section aria-labelledby="last-post">
          <h2 id="last-post" className={`mb-0.5 ${PENCIL}`}>
            {copy.lastPost}
          </h2>
          <PostRow post={last} />
        </section>
      )}
      {earlier.length > 0 && (
        <details>
          <summary className="inline-flex min-h-[44px] cursor-pointer items-center text-foreground underline underline-offset-4">{copy.earlier(earlier.length)}</summary>
          <ul className="mt-2 divide-y divide-[var(--hairline)]">
            {earlier.map((post) => (
              <li key={post.id} className="py-4">
                <PostRow post={post} />
              </li>
            ))}
          </ul>
        </details>
      )}
      {lines.length > 0 && (
        <p className={PENCIL}>
          <span className="text-foreground">{copy.voice}:</span> {lines.join(" · ")}
        </p>
      )}
    </div>
  );
}
