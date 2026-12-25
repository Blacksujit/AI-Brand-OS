"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { GeneratedPost, PostFormat } from "@/lib/studio/schema";

const FORMAT_LABEL: Record<PostFormat, string> = {
  linkedin: "LinkedIn",
  x: "X post",
  x_short: "X one-liner",
};

const COPIED_RESET_MS = 1500;

export function PostCard({ post }: { post: GeneratedPost }) {
  const [copied, setCopied] = useState(false);

  async function copy(): Promise<void> {
    await navigator.clipboard.writeText(post.text);
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_RESET_MS);
  }

  return (
    <article className="flex flex-col rounded-2xl border border-border/10 bg-card p-6">
      <header className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-widest text-orange-600">{FORMAT_LABEL[post.format]}</span>
        <span className="font-mono text-xs text-muted-foreground">{post.text.length} chars</span>
      </header>
      {post.angle && <p className="mt-2 text-sm italic text-muted-foreground">Angle: {post.angle}</p>}
      <p className="mt-4 flex-1 whitespace-pre-wrap leading-relaxed">{post.text}</p>
      <Button variant="outline" size="sm" className="mt-5 self-start rounded-[20px]" onClick={copy}>
        {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </article>
  );
}
