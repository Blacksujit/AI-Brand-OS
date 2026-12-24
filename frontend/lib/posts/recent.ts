/**
 * The author's last few finished posts, kept on this device only (spec 036 S2, decision B). Pure: the hook in
 * features/posts stores the list; this file builds, adds and parses it.
 */
import type { Channel, ChannelVersion } from "@/lib/channels/limits";
import type { SentenceStatus } from "@/lib/sources/attribute";

export const RECENT_LIMITS = {
  entries: 20,
  /** LinkedIn's limit: a rewrite never needs more, so a longer stored post was not written by us. */
  postMax: 3000,
  idMax: 64,
} as const;

export interface RecentPost {
  id: string;
  /** ISO time the rewrite landed. */
  at: string;
  post: string;
  /** Sentences that state something (sourced + unsourced). Linking sentences hold no claim, so they are not counted. */
  claims: number;
  /** Claims traced to the author's own words. */
  traced: number;
  /** LinkedIn first, then every channel version written. */
  channels: Channel[];
}

export interface RecentPosts {
  version: 1;
  /** Newest first. */
  posts: RecentPost[];
}

/** The parts of a rewrite answer a recent post is built from. */
export interface FinishedRewrite {
  post: string;
  sentences: ReadonlyArray<{ status: SentenceStatus }>;
  versions: ReadonlyArray<Pick<ChannelVersion, "channel">>;
}

const CHANNELS: readonly Channel[] = ["linkedin", "x", "threads"];
const ID_PATTERN = /^[A-Za-z0-9-]+$/;

export function emptyRecentPosts(): RecentPosts {
  return { version: 1, posts: [] };
}

export function recentPostFrom(rewrite: FinishedRewrite, at: string, id: string): RecentPost {
  const traced = rewrite.sentences.filter((sentence) => sentence.status === "sourced").length;
  const unsourced = rewrite.sentences.filter((sentence) => sentence.status === "unsourced").length;
  const written = new Set<Channel>(["linkedin", ...rewrite.versions.map((version) => version.channel)]);
  return {
    id,
    at,
    post: rewrite.post.slice(0, RECENT_LIMITS.postMax),
    claims: traced + unsourced,
    traced,
    channels: CHANNELS.filter((channel) => written.has(channel)),
  };
}

/** Newest first; past the cap the oldest drops. */
export function addRecentPost(list: RecentPosts, entry: RecentPost): RecentPosts {
  const rest = list.posts.filter((post) => post.id !== entry.id);
  return { version: 1, posts: [entry, ...rest].slice(0, RECENT_LIMITS.entries) };
}

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

function parseEntry(raw: unknown): RecentPost | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { id, at, post, claims, traced, channels } = raw as Record<string, unknown>;
  if (typeof id !== "string" || id.length > RECENT_LIMITS.idMax || !ID_PATTERN.test(id)) return null;
  if (typeof at !== "string" || Number.isNaN(Date.parse(at))) return null;
  if (typeof post !== "string" || post.trim() === "" || post.length > RECENT_LIMITS.postMax) return null;
  if (!isCount(claims) || !isCount(traced) || traced > claims) return null;
  if (!Array.isArray(channels) || channels.length === 0) return null;
  if (!channels.every((channel) => CHANNELS.includes(channel as Channel))) return null;
  if (new Set(channels).size !== channels.length) return null;
  return { id, at, post, claims, traced, channels: channels as Channel[] };
}

/**
 * Null when the stored value is not a list at all (the hook then starts empty). A damaged entry is dropped on its own,
 * so one bad write does not cost the rest of the list.
 */
export function parseRecentPosts(raw: unknown): RecentPosts | null {
  if (typeof raw !== "object" || raw === null) return null;
  const value = raw as Record<string, unknown>;
  if (value.version !== 1 || !Array.isArray(value.posts)) return null;
  const posts: RecentPost[] = [];
  for (const item of value.posts) {
    const entry = parseEntry(item);
    if (!entry || posts.some((post) => post.id === entry.id)) continue;
    posts.push(entry);
    if (posts.length === RECENT_LIMITS.entries) break;
  }
  return { version: 1, posts };
}
