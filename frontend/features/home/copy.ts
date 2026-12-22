import { calendarDay } from "@/features/auth/copy";
import type { FixAllowanceResponse } from "@/lib/fix/schema";
import type { VoiceProfile } from "@/lib/voice/fingerprint";

/** Words on /home (spec 036 S4). Pure: the page passes in what it has read. */
export const HOME_COPY = {
  title: "What are you posting this week?",
  draftLabel: "Your draft, or a few notes",
  draftPlaceholder: "Closed the books in 4 days this month, down from 9. The fix was boring: one shared checklist.",
  draftButton: "Mark my draft",
  draftNote: "We mark what reads like a template, then ask you a few questions.",
  draftRefused: "Your browser didn't let us keep the draft for the next page.",
  draftOpenEditor: "Open the editor and paste it there",
  margin: {
    freeTitle: "Free rewrites",
    proTitle: "Your plan",
    loading: "Reading your count…",
    unknown: "We couldn't read your count just now. Your rewrites are still there.",
    expired: "Your Pro code has ended. You're back on the free plan.",
    freeNote: "Each one is a full post, every claim traced to your facts. They don't expire.",
    proNote: "It never renews by itself.",
    moreTitle: "When you want more",
    more: (price: number, card: boolean) => `Pro is ₹${price} for 30 days, paid once by ${card ? "card or UPI" : "UPI"}. It never renews by itself.`,
    seePro: "See what Pro adds to your post",
  },
  desk: {
    title: "Your desk",
    recent: "Recent posts",
    onDevice: "On this device",
    recentEmpty: "Empty for now. Your posts land here.",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Couldn't copy",
    facts: "Facts on file",
    factsNote: "Saved from your answers. Every rewrite can use them, and each line says which one.",
    factsEmpty: "Your answers become facts you can reuse.",
    factCount: (n: number) => `${n} ${n === 1 ? "fact" : "facts"} on file`,
    voice: "Your voice",
    voiceEmpty: "Add a few of your own posts in the editor and we'll learn how you write.",
    loading: "Loading…",
  },
  pro: {
    eyebrow: (day: string) => `From your post on ${day}`,
    title: "What Pro adds to that post",
    sub: "Same facts, nothing new invented. Pro writes the other two versions and gives you a brief every Monday.",
    written: "Written",
    slot: "Pro writes these too",
    briefTitle: "Monday brief",
    briefSub: "Each Monday: three short questions, then the week's post. Yours would start with:",
    getPro: (price: number) => `Get Pro, ₹${price}`,
    terms: (fixes: number) => `30 days and ${fixes} posts. Paid once, never renews.`,
    plans: "See all plans",
  },
  monday: {
    eyebrow: "It's Monday.",
    title: "Your brief is ready to start.",
    button: "Start the brief",
    orPost: "Or write any post below.",
  },
  firstRun: {
    title: "Your first post, in three steps.",
    steps: [
      { title: "Paste a post or a few notes.", detail: "We mark what reads like a template." },
      { title: "Answer a few questions.", detail: "Real numbers and names from your work." },
      { title: "Get your post.", detail: "Each line shows where it came from." },
    ],
    button: "Write my first post",
  },
} as const;

/** What the margin shows. `undefined` allowance = still loading; `null` = could not be read (never guessed). */
export type Margin =
  | { kind: "loading" }
  | { kind: "unknown" }
  | { kind: "expired" }
  | { kind: "free"; used: boolean[]; summary: string; label: string }
  | { kind: "pro"; line: string };

/** Beyond this the pen boxes stop being a picture; the line alone says it. */
const MAX_BOXES = 10;

export function marginOf(allowance: FixAllowanceResponse | null | undefined): Margin {
  if (allowance === undefined) return { kind: "loading" };
  if (allowance === null) return { kind: "unknown" };
  if (allowance.plan === "expired") return { kind: "expired" };
  const { remaining, limit } = allowance;
  if (allowance.plan === "pro") {
    const left = `${remaining} of ${limit} posts left`;
    return { kind: "pro", line: allowance.expiresOn ? `Pro until ${calendarDay(allowance.expiresOn)} · ${left}` : `Pro · ${left}` };
  }
  const usedCount = Math.min(limit, Math.max(0, limit - remaining));
  const used = limit <= MAX_BOXES ? Array.from({ length: limit }, (_, i) => i < usedCount) : [];
  const summary = remaining === 0 ? `All ${limit} used` : `${remaining} of ${limit} left`;
  const label = remaining === 0 ? `All ${limit} free posts used` : `${remaining} of ${limit} free posts left`;
  return { kind: "free", used, summary, label };
}

/** The free posts beside the boxes on the first visit (spec 038, canvas row 11). They are per account, ever. */
export function freePostsLine(remaining: number, limit: number): { count: string; note: string | null } {
  if (remaining <= 0) return { count: `All ${limit} free posts used`, note: null };
  const count = remaining >= limit ? `${limit} free ${limit === 1 ? "post" : "posts"}` : `${remaining} of ${limit} free posts left`;
  return { count, note: remaining === 1 ? "It doesn't expire." : "They don't expire." };
}

/**
 * Which plan's screen to show. A Pro code whose count could not be read stays "unknown": it gets neither the Pro
 * lines nor the upsell. Without a code the person is on Free whatever the server said.
 */
export type PlanView = "pending" | "free" | "pro" | "unknown";

export function planViewOf(allowance: FixAllowanceResponse | null | undefined, hasCode: boolean): PlanView {
  if (allowance === undefined) return "pending";
  if (allowance === null) return hasCode ? "unknown" : "free";
  return allowance.plan === "pro" ? "pro" : "free";
}

/** Only lines the stored profile proves; nothing guessed about tone. */
export function voiceLines(profile: VoiceProfile | null): string[] {
  if (!profile || profile.exemplars.length === 0) return [];
  const n = profile.exemplars.length;
  const lines = [`Learned from your ${n} ${n === 1 ? "post" : "posts"}`];
  const words = Math.round(profile.stats.avgSentenceWords);
  if (Number.isFinite(words) && words > 0) lines.push(`About ${words} ${words === 1 ? "word" : "words"} a sentence`);
  return lines;
}

const TITLE_MAX = 90;

/** A recent post's title: its first non-empty line, cut at a word near TITLE_MAX characters. */
export function firstLine(post: string): string {
  const line = post.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  if (line.length <= TITLE_MAX) return line;
  const cut = line.slice(0, TITLE_MAX);
  const space = cut.lastIndexOf(" ");
  return `${(space > TITLE_MAX / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** The line above the headline. No name: no greeting with a blank in it. */
export function greetingOf(firstName: string | null, firstRun: boolean): string | null {
  if (firstRun) return firstName ? `You're in, ${firstName}.` : "You're in.";
  return firstName ? `Back again, ${firstName}.` : null;
}

/** Monday in the given time zone (the browser's when omitted), so the brief comes first on the author's Monday. */
export function isMonday(now: Date, timeZone?: string): boolean {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone }).format(now) === "Mon";
}
