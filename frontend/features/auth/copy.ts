import type { FixAllowanceResponse } from "@/lib/fix/schema";

/** The free posts are per account, ever (spec 035 D1). */
export function firstPostsFree(count: number): string {
  return count === 1 ? "Your first post is free." : `Your first ${count} posts are free.`;
}

export const LOGIN_COPY = {
  title: firstPostsFree,
  sub: "Sign in with Google. You tell us what happened, and every line of the post traces back to something you said.",
  google: "Continue with Google",
  example: {
    label: "A made-up example",
    said: "You said",
    words: "9 days down to 4.",
    line: "We closed the books in 4 days this month. It used to take 9.",
  },
  problems: {
    unavailable: "Sign-in isn't available right now. Try again in a few minutes.",
    failed: "Google sign-in didn't finish. Nothing was lost. Try again.",
  },
} as const;

export type LoginProblem = keyof typeof LOGIN_COPY.problems;

export const ACCOUNT_COPY = {
  title: "Your account.",
  welcome: "You are signed in.",
  openWorkspace: "Go to your workspace",
  openBrief: "Monday brief",
  signedInAs: "Signed in as",
  signOut: "Sign out",
  note: "While you are signed in, your people, facts and voice profile are copied to our servers so they follow you to your other devices. They are stored as plain text, only your account can read them through the app, and whoever runs Plainspoke can read them in the database. Your drafts are never copied.",
  lastSynced: "Last synced",
  neverSynced: "Not synced yet on this device.",
  lastFailed: "The last sync did not finish. Your data on this device is safe. It will try again next time you open the app.",
  deleteTitle: "Delete everything",
  deleteBody: "Removes every copy we hold of your people, facts and voice profile, then signs you out. What is saved in this browser stays here.",
  deleteButton: "Delete my synced data",
  deleteConfirm: "Yes, delete and sign out",
  deleteCancel: "Keep it",
  deleteFailed: "That did not go through, so nothing was changed. Try again in a minute.",
} as const;

export const HEADER_COPY = {
  signIn: "Sign in",
  account: "Account",
  home: "Home",
  write: "Write",
  facts: "Facts",
  waitlist: "Waitlist",
  pricing: "Pricing",
  workspace: "Workspace",
  brief: "Monday brief",
} as const;

export const ACCOUNT_MENU_COPY = {
  buttonLabel: (name: string) => `Account menu, ${name}`,
  workspace: "Workspace",
  brief: "Monday brief",
  account: "Account and sync",
  plans: "Plans and Pro",
  signOut: "Sign out",
} as const;

/** "Sun 17 Jan". A Pro code's last day is a UTC calendar day, so it is shown as that day in every time zone. */
export function calendarDay(isoDay: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).formatToParts(
    new Date(`${isoDay}T00:00:00Z`),
  );
  const part = (type: Intl.DateTimeFormatPartTypes): string => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("weekday")} ${part("day")} ${part("month")}`;
}

/** The plan line under the email in the account menu. `null` (allowance unknown) means: show no line, guess nothing. */
export function planLine(allowance: FixAllowanceResponse | null): string | null {
  if (!allowance) return null;
  if (allowance.plan === "expired") return "Your Pro code has ended";
  if (allowance.plan === "pro") {
    return allowance.expiresOn
      ? `Pro until ${calendarDay(allowance.expiresOn)}`
      : `Pro · ${allowance.remaining} of ${allowance.limit} posts left`;
  }
  const { remaining, limit } = allowance;
  if (remaining === 0) return `Free · all ${limit} posts used`;
  return `Free · ${remaining} of ${limit} ${limit === 1 ? "post" : "posts"} left`;
}

/** What the first screen says about a code just entered (spec 035 S3). The refusals the server words itself are not here. */
export const CODE_COPY = {
  started: (expiresOn: string | null, remaining: number) =>
    `Pro is on${expiresOn ? ` until ${calendarDay(expiresOn)}` : ""}. ${remaining} ${remaining === 1 ? "post" : "posts"} left.`,
  expired: "That code has ended. Pay again to get Pro back.",
  usedUp: "That code has no posts left.",
  failed: "We couldn't check your code just now. Try again in a minute.",
} as const;

/** The handwritten letter on the account button. */
export function initialOf(firstName: string | null, email: string | null): string {
  return (firstName || email || "").charAt(0).toUpperCase();
}
