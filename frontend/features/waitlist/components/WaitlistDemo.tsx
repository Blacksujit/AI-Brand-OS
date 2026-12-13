"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { GATE_COPY } from "@/lib/gate/copy";
import type { RefusalReason } from "@/lib/gate/classify";
import { ROAST_LIMITS } from "@/lib/roast/schema";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
import { quickCheck, type QuickCheck } from "@/features/waitlist/quickCheck";
import { WAITLIST_PAGE_COPY as copy } from "@/features/waitlist/copy";

export function quickCheckMessage(result: QuickCheck): string {
  switch (result.kind) {
    case "empty":
      return "";
    case "refused":
      return GATE_COPY[result.reason as RefusalReason];
    case "not-english":
      return copy.demoNotEnglish;
    case "none":
      return copy.demoNone;
    case "marked":
      return copy.demoMarked(result.count);
  }
}

/** Paste a draft, see the generic phrases marked. Browser only: nothing here is sent or stored. */
export function WaitlistDemo() {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const deferred = useDeferredValue(draft);
  const message = useMemo(() => quickCheckMessage(quickCheck(deferred)), [deferred]);

  return (
    <section aria-labelledby="waitlist-demo-label" className="mt-10">
      <p id="waitlist-demo-label" className="mb-3 text-sm font-medium">
        {copy.demoLabel}
      </p>
      <LivePenInput
        id="waitlist-demo-post"
        inputRef={inputRef}
        value={draft}
        onChange={setDraft}
        maxLength={ROAST_LIMITS.postMax}
        placeholder={copy.demoPlaceholder}
        label={copy.demoLabel}
        minRows={5}
        quick
      />
      <p aria-live="polite" className="mt-3 min-h-6 max-w-[52ch] text-sm">
        {message}
      </p>
      <p className="mt-1 max-w-[52ch] text-xs text-muted-foreground">{copy.demoPrivacy}</p>
    </section>
  );
}
