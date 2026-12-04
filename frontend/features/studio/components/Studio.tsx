"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/features/ui/Button";
import { Input } from "@/features/ui/Input";
import { Textarea } from "@/features/ui/Textarea";
import { generatePosts } from "@/features/studio/api";
import { STUDIO_EXAMPLE } from "@/features/studio/example";
import { GenericMeter } from "@/features/studio/components/GenericMeter";
import { PostCard } from "@/features/studio/components/PostCard";
import { STUDIO_LIMITS, type StudioErrorResponse, type StudioResponse } from "@/lib/studio/schema";

const ACCESS_CODE_STORAGE_KEY = "brandos.accessCode";

interface FieldProps {
  id: string;
  label: string;
  hint: string;
  value: string;
  max: number;
  rows: number;
  placeholder: string;
  onChange: (value: string) => void;
}

function Field({ id, label, hint, value, max, rows, placeholder, onChange }: FieldProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <span className="font-mono text-xs text-muted-foreground">
          {value.length}/{max}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      <Textarea
        id={id}
        value={value}
        maxLength={max}
        rows={rows}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 rounded-xl text-base"
      />
    </div>
  );
}

function QuotaNotice({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-orange-500/40 bg-orange-500/5 p-6">
      <p className="font-semibold">{message}</p>
      <p className="mt-2 text-muted-foreground">
        Packs start at ₹299 / $5 for 60 posts. Pay once, no subscription. You&apos;ll get an access code by email.
      </p>
      <Button size="lg" className="mt-4 rounded-[20px] font-semibold" asChild>
        <a href="#pricing">
          See packs <ArrowRight className="ml-2 h-4 w-4" />
        </a>
      </Button>
    </div>
  );
}

interface StudioProps {
  /** Text to place in "past posts", e.g. the visitor's own post carried over from the roaster. */
  prefillPastPosts?: string;
}

/** Free, no-signup post generator: past posts + what you shipped → three posts in your voice. */
export function Studio({ prefillPastPosts }: StudioProps = {}) {
  const [pastPosts, setPastPosts] = useState("");
  const [shipped, setShipped] = useState("");
  const [why, setWhy] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<StudioResponse | null>(null);
  const [error, setError] = useState<StudioErrorResponse | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAccessCode(window.localStorage.getItem(ACCESS_CODE_STORAGE_KEY) ?? "");
  }, []);

  useEffect(() => {
    if (prefillPastPosts) setPastPosts(prefillPastPosts.slice(0, STUDIO_LIMITS.pastPostsMax));
  }, [prefillPastPosts]);

  function fillExample(): void {
    setPastPosts(STUDIO_EXAMPLE.pastPosts);
    setShipped(STUDIO_EXAMPLE.shipped);
    setWhy(STUDIO_EXAMPLE.why);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const code = accessCode.trim();
    const outcome = await generatePosts({
      pastPosts,
      shipped,
      why: why.trim() || undefined,
      accessCode: code || undefined,
    });
    setLoading(false);
    if (outcome.ok) {
      setResult(outcome.data);
      if (code) window.localStorage.setItem(ACCESS_CODE_STORAGE_KEY, code);
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } else {
      setError(outcome.error);
    }
  }

  return (
    <section id="studio" className="mx-auto max-w-5xl scroll-mt-12 px-6 py-16">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Try it now. Free, no signup.</h2>
        <p className="mt-3 text-muted-foreground">Two boxes, about a minute. 3 free runs a day.</p>
      </div>

      <form onSubmit={onSubmit} className="mx-auto mt-10 max-w-3xl space-y-6 rounded-2xl border border-border/10 bg-card p-6 sm:p-8">
        <div className="flex justify-end">
          <Button type="button" variant="ghost" size="sm" onClick={fillExample} className="text-orange-600">
            <Sparkles className="mr-2 h-4 w-4" /> Fill with a made-up example
          </Button>
        </div>
        <Field
          id="pastPosts"
          label="1. Paste 2–5 posts you wrote"
          hint="From LinkedIn, X or anywhere. Put --- between posts. This is how we learn your voice."
          value={pastPosts}
          max={STUDIO_LIMITS.pastPostsMax}
          rows={7}
          placeholder={"spent the weekend fixing our flaky tests...\n---\nshipped dark mode today..."}
          onChange={setPastPosts}
        />
        <Field
          id="shipped"
          label="2. What did you ship?"
          hint="Paste release notes, a PR description, a changelog, or just describe it."
          value={shipped}
          max={STUDIO_LIMITS.shippedMax}
          rows={5}
          placeholder="Released v2 of ... It now ..."
          onChange={setShipped}
        />
        <Field
          id="why"
          label="Why did it matter? (optional, makes posts much better)"
          hint="One or two sentences in your own words. The story is what makes people read."
          value={why}
          max={STUDIO_LIMITS.whyMax}
          rows={2}
          placeholder="Users kept hitting ... so we ..."
          onChange={setWhy}
        />
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">Have an access code?</summary>
          <Input
            aria-label="Access code"
            value={accessCode}
            maxLength={STUDIO_LIMITS.accessCodeMax}
            onChange={(event) => setAccessCode(event.target.value)}
            placeholder="e.g. PRO-7KQ2"
            className="mt-2 max-w-xs rounded-xl font-mono uppercase"
          />
        </details>

        {error && error.error !== "quota" && (
          <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm">
            {error.message}
          </p>
        )}

        <Button type="submit" size="lg" disabled={loading} className="w-full rounded-[20px] font-semibold">
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Writing in your voice… (about 15 seconds)
            </>
          ) : (
            <>
              Write my posts <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <div ref={resultsRef} className="mx-auto mt-10 max-w-5xl scroll-mt-8 space-y-6" aria-live="polite">
        {error?.error === "quota" && <QuotaNotice message={error.message} />}
        {result && (
          <>
            <div className="grid gap-6 md:grid-cols-3">
              {result.posts.map((post) => (
                <PostCard key={post.format} post={post} />
              ))}
            </div>
            <GenericMeter before={result.voice.before} after={result.voice.after} />
            <p className="text-center text-sm text-muted-foreground">
              {result.remaining > 0
                ? `${result.remaining} run${result.remaining === 1 ? "" : "s"} left today. Not quite right? Add a "why" and run it again.`
                : "That was your last free run today."}{" "}
              <a href="#pricing" className="underline underline-offset-4 hover:text-foreground">
                Get a pack
              </a>{" "}
              to keep going.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
