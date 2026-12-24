"use client";

import { usePipelineStage } from "@/features/redpen/usePipelineStage";

/** What a running wait is doing now, beside a moving pen. Moves on a timer, one named stage at a time. */
export function StageLine({ stages }: { stages: readonly string[] }) {
  const stage = usePipelineStage(stages.length);
  return (
    <ol role="status" aria-live="polite" aria-label="What is happening">
      {stages.map((label, index) => (
        <li
          key={label}
          aria-current={index === stage ? "step" : undefined}
          className={index === stage ? "flex items-center gap-3 text-lg text-foreground" : "hidden"}
        >
          <span aria-hidden className="wait-pen inline-block h-[3px] w-10 shrink-0 bg-[var(--pen)]" />
          {label}
        </li>
      ))}
    </ol>
  );
}
