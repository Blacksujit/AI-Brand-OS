import type { Channel } from "@/lib/channels/limits";
import type { RecentPost } from "@/lib/posts/recent";

const CHANNEL_NAMES: Readonly<Record<Channel, string>> = { linkedin: "LinkedIn", x: "X", threads: "Threads" };

function traceLine({ claims, traced }: Pick<RecentPost, "claims" | "traced">): string {
  if (claims === 0) return "no claims to trace";
  if (traced === claims) return "every claim traced";
  return `${traced} of ${claims} ${claims === 1 ? "claim" : "claims"} traced`;
}

/**
 * "Fri 19 Dec · LinkedIn · every claim traced". `timeZone` is for tests; the page uses the browser's own, so the day
 * is the author's day.
 */
export function recentPostMeta(post: RecentPost, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone }).formatToParts(
    new Date(post.at),
  );
  const part = (type: Intl.DateTimeFormatPartTypes): string => parts.find((p) => p.type === type)?.value ?? "";
  const day = `${part("weekday")} ${part("day")} ${part("month")}`;
  const channels = post.channels.map((channel) => CHANNEL_NAMES[channel]).join(", ");
  return `${day} · ${channels} · ${traceLine(post)}`;
}
