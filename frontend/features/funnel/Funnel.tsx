"use client";

import { useState } from "react";
import { SlopRoaster } from "@/features/roast/components/SlopRoaster";
import { Studio } from "@/features/studio/components/Studio";

/** Roast first, then write: carries the visitor's own post from the roaster into the Studio's past posts. */
export function Funnel() {
  const [prefillPastPosts, setPrefillPastPosts] = useState<string | undefined>(undefined);

  function onWriteMine(ownPost: string | null): void {
    if (ownPost) setPrefillPastPosts(ownPost);
    requestAnimationFrame(() => document.getElementById("studio")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <>
      <SlopRoaster onWriteMine={onWriteMine} />
      <Studio prefillPastPosts={prefillPastPosts} />
    </>
  );
}
