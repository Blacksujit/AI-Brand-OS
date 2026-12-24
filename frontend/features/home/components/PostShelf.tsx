"use client";

import { useState } from "react";
import { firstLine, HOME_COPY, voiceLines } from "@/features/home/copy";
import { recentPostMeta } from "@/features/posts/copy";
import { JourneySection } from "@/features/layout/JourneyScreen";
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
    <>
      {last && (
        <JourneySection title={copy.lastPost} action={<CopyButton text={last.post} />}>
          <div className={JOURNEY_SHEET}>
            <PostText post={last} />
          </div>
        </JourneySection>
      )}
      {earlier.length > 0 && (
        <details className="mt-2">
          <summary className={`${JOURNEY_LINK} cursor-pointer`}>{copy.earlier(earlier.length)}</summary>
          <ul className="divide-y divide-[var(--hairline)]">
            {earlier.map((post) => (
              <li key={post.id} className="flex items-start justify-between gap-4 py-4">
                <PostText post={post} />
                <CopyButton text={post.post} />
              </li>
            ))}
          </ul>
        </details>
      )}
      {lines.length > 0 && (
        <JourneySection title={copy.voice}>
          <p className="text-muted-foreground">{lines.join(" · ")}</p>
        </JourneySection>
      )}
    </>
  );
}
