export const LOGIN_COPY = {
  title: "Sign in.",
  sub: (free: number) =>
    `Sign in with Google to get ${free} free rewrites. Your account also keeps your facts and voice on every device you use.`,
  google: "Continue with Google",
  problems: {
    unavailable: "Sign-in isn't available right now. Try again in a few minutes.",
    failed: "Google sign-in didn't complete. Try again.",
  },
} as const;

export type LoginProblem = keyof typeof LOGIN_COPY.problems;

export const ACCOUNT_COPY = {
  title: "Your account.",
  welcome: "You are signed in.",
  openEditor: "Open the editor",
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
} as const;
