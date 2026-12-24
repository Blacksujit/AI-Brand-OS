import type { RecentPost } from "@/lib/posts/recent";

/** Boxes in the weeks row on /home. */
export const WEEK_BOXES = 6;

export type WeekBox = "written" | "now" | "ahead";

export interface WeeksWritten {
  /** Weeks with at least one finished post, among the posts still kept. */
  count: number;
  thisWeek: boolean;
  /** Written weeks first, then the one to write next, then the ones ahead. A missed week leaves no gap. */
  boxes: WeekBox[];
}

/** The Monday this moment's week starts on, in the browser's time zone. */
function weekOf(at: Date): string {
  const sinceMonday = (at.getDay() + 6) % 7;
  return new Date(at.getFullYear(), at.getMonth(), at.getDate() - sinceMonday).toDateString();
}

/**
 * This is the person's first week, as far as anyone can tell: one week here, and no free post used on another device.
 * `used` is null with a Pro code, where nothing says what was written before.
 */
export function isFirstWeek(weeks: Pick<WeeksWritten, "count" | "thisWeek">, posts: number, used: number | null): boolean {
  return weeks.thisWeek && weeks.count === 1 && used !== null && used <= posts;
}

export function weeksWritten(posts: readonly Pick<RecentPost, "at">[], now: Date): WeeksWritten {
  const weeks = new Set(posts.map((post) => weekOf(new Date(post.at))));
  const thisWeek = weeks.has(weekOf(now));
  // Past the row's end there is always room for the week still to write.
  const struck = Math.min(weeks.size, thisWeek ? WEEK_BOXES : WEEK_BOXES - 1);
  const boxes = Array.from({ length: WEEK_BOXES }, (_, i): WeekBox => (i < struck ? "written" : i === struck ? "now" : "ahead"));
  return { count: weeks.size, thisWeek, boxes };
}
