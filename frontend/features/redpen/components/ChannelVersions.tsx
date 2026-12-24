"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy, Lock } from "lucide-react";
import { CHANNEL_LIMITS, weightedLength, type ChannelVersion } from "@/lib/channels/limits";
import type { ExtraChannel } from "@/lib/prompts/channels";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { OUTLINE_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";

interface ChannelVersionsProps {
  versions: readonly ChannelVersion[];
  locked: readonly ExtraChannel[];
  /** A locked version, or "Already paid?", was tapped. */
  onLockedTap?: () => void;
  /** The Pro panel, once a tap has opened it. */
  paywall?: ReactNode;
}

/** Compose screens that accept prefilled text. Only the first post of an X thread can be prefilled. */
const COMPOSE_URL: Readonly<Record<ExtraChannel, (text: string) => string>> = {
  x: (text) => `https://x.com/intent/post?text=${encodeURIComponent(text)}`,
  threads: (text) => `https://www.threads.net/intent/post?text=${encodeURIComponent(text)}`,
};

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" onClick={() => void copy()} className={`${OUTLINE_BUTTON} px-3 py-1`} aria-label={label}>
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {copied ? REDPEN_COPY.copied : REDPEN_COPY.copyButton}
    </button>
  );
}

function VersionCard({ version }: { version: ChannelVersion }) {
  const channel = version.channel as ExtraChannel;
  const name = REDPEN_COPY.channelName[channel];
  const { maxChars } = CHANNEL_LIMITS[channel];
  const first = version.parts[0] ?? "";

  return (
    <section aria-label={name} className="border border-foreground bg-[var(--sheet)] p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="text-lg font-extrabold text-foreground">{name}</h4>
        {version.parts.length > 1 && (
          <span className="text-base text-muted-foreground">{REDPEN_COPY.threadOf(version.parts.length)}</span>
        )}
      </div>

      <ol className="mt-3 space-y-4">
        {version.parts.map((part, i) => (
          <li key={i} className="border-l-2 border-[var(--hairline)] pl-4">
            <p className="whitespace-pre-line text-[15px] text-foreground">{part}</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-base tabular-nums text-muted-foreground">
                {weightedLength(part, channel)} / {maxChars}
              </span>
              <CopyButton text={part} label={REDPEN_COPY.copyPart(name, i + 1)} />
            </div>
          </li>
        ))}
      </ol>

      {version.truncated && <p className="mt-3 text-base text-[var(--pen)]">{REDPEN_COPY.truncatedNote}</p>}

      <a
        href={COMPOSE_URL[channel](first)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${OUTLINE_BUTTON} mt-4`}
      >
        {REDPEN_COPY.openIn(name)}
      </a>
    </section>
  );
}

/** The same post for X and Threads (Pro). Without Pro, two locked buttons; the Pro panel opens only when one is tapped. */
export function ChannelVersions({ versions, locked, onLockedTap, paywall }: ChannelVersionsProps) {
  if (versions.length === 0 && locked.length === 0) return null;

  return (
    <div className="mt-12">
      <h3 className="text-xl font-extrabold text-foreground">{REDPEN_COPY.versionsTitle}</h3>
      {versions.length > 0 && (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {versions.map((version) => (
            <VersionCard key={version.channel} version={version} />
          ))}
        </div>
      )}
      {locked.length > 0 && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {locked.map((channel) => (
              <button key={channel} type="button" onClick={onLockedTap} className={OUTLINE_BUTTON}>
                <Lock aria-hidden="true" className="h-4 w-4 shrink-0" />
                {REDPEN_COPY.lockedButton(REDPEN_COPY.channelName[channel])}
              </button>
            ))}
          </div>
          <button type="button" onClick={onLockedTap} className={`${TEXT_BUTTON} mt-2`}>
            {REDPEN_COPY.codeSummary}
          </button>
          {paywall}
        </>
      )}
    </div>
  );
}
