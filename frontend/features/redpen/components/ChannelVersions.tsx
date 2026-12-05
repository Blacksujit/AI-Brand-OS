"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Lock } from "lucide-react";
import { CHANNEL_LIMITS, weightedLength, type ChannelVersion } from "@/lib/channels/limits";
import type { ExtraChannel } from "@/lib/prompts/channels";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { OUTLINE_BUTTON, SOLID_BUTTON } from "@/features/redpen/ui";
import { AccessCodeForm } from "@/features/redpen/components/AccessCodeForm";

interface ChannelVersionsProps {
  versions: readonly ChannelVersion[];
  locked: readonly ExtraChannel[];
  /** Saved code, prefilled in the "Have an access code?" field under the locked cards. */
  accessCode: string;
  /** Reruns the rewrite with a Pro code, which unlocks these versions. */
  onUseCode: (code: string) => void;
  busy: boolean;
}

/** Compose screens that accept prefilled text. Only the first post of an X thread can be prefilled. */
const COMPOSE_URL: Readonly<Record<ExtraChannel, (text: string) => string>> = {
  x: (text) => `https://x.com/intent/post?text=${encodeURIComponent(text)}`,
  threads: (text) => `https://www.threads.net/intent/post?text=${encodeURIComponent(text)}`,
};

/** Bar widths for the locked preview, in percent. Decorative only. */
const LOCKED_BARS = [92, 78, 85, 40] as const;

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
    <button type="button" onClick={() => void copy()} className={`${OUTLINE_BUTTON} px-3 py-1.5`} aria-label={label}>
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
    <section aria-label={name} className="border border-foreground bg-[var(--paper-sheet)] p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="text-lg font-extrabold text-foreground">{name}</h4>
        {version.parts.length > 1 && (
          <span className="text-sm text-muted-foreground">{REDPEN_COPY.threadOf(version.parts.length)}</span>
        )}
      </div>

      <ol className="mt-3 space-y-4">
        {version.parts.map((part, i) => (
          <li key={i} className="border-l-2 border-[var(--paper-rule)] pl-4">
            <p className="whitespace-pre-line text-[15px] text-foreground">{part}</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-xs tabular-nums text-muted-foreground">
                {weightedLength(part, channel)} / {maxChars}
              </span>
              <CopyButton text={part} label={REDPEN_COPY.copyPart(name, i + 1)} />
            </div>
          </li>
        ))}
      </ol>

      {version.truncated && <p className="mt-3 text-sm text-[var(--pen-red)]">{REDPEN_COPY.truncatedNote}</p>}

      <a
        href={COMPOSE_URL[channel](first)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${SOLID_BUTTON} mt-4 px-5 py-2 text-sm`}
      >
        {REDPEN_COPY.openIn(name)}
      </a>
    </section>
  );
}

function LockedCard({ channel }: { channel: ExtraChannel }) {
  return (
    <div className="border border-dashed border-muted-foreground p-5" aria-hidden="true">
      <h4 className="text-lg font-extrabold text-muted-foreground">{REDPEN_COPY.channelName[channel]}</h4>
      <div className="mt-4 space-y-2 blur-[2px]">
        {LOCKED_BARS.map((width) => (
          <div key={width} className="h-3 rounded-sm bg-[var(--paper-rule)]" style={{ width: `${width}%` }} />
        ))}
      </div>
    </div>
  );
}

/** The same post for X and Threads (Pro), or a locked preview with the upgrade link. */
export function ChannelVersions({ versions, locked, accessCode, onUseCode, busy }: ChannelVersionsProps) {
  if (versions.length === 0 && locked.length === 0) return null;

  return (
    <div className="mt-12">
      <h3 className="text-xl font-extrabold text-foreground">{REDPEN_COPY.versionsTitle}</h3>
      <div className="mt-4 grid gap-5 md:grid-cols-2">
        {versions.map((version) => (
          <VersionCard key={version.channel} version={version} />
        ))}
        {locked.map((channel) => (
          <LockedCard key={channel} channel={channel} />
        ))}
      </div>
      {locked.length > 0 && (
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 text-foreground">
            <Lock className="h-4 w-4 shrink-0" />
            {REDPEN_COPY.lockedBody}
          </p>
          <Link href="/pricing" className={`${SOLID_BUTTON} px-5 py-2 text-sm`}>
            {REDPEN_COPY.lockedLink}
          </Link>
        </div>
      )}
      {locked.length > 0 && (
        <details className="mt-4 max-w-2xl">
          <summary className="cursor-pointer text-sm text-muted-foreground underline underline-offset-4">
            {REDPEN_COPY.codeSummary}
          </summary>
          <div className="mt-3">
            <AccessCodeForm id="locked-access-code" initialCode={accessCode} onUseCode={onUseCode} busy={busy} />
          </div>
        </details>
      )}
    </div>
  );
}
