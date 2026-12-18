export const LOGIN_COPY = {
  title: "Sign in.",
  sub: "Accounts are for people with an access code. Enter it, then continue with Google.",
  label: "Access code",
  check: "Check my code",
  checking: "Checking...",
  accepted: "Code accepted. Sign in within 15 minutes.",
  google: "Continue with Google",
  offline: "Couldn't reach us. Check your connection and try again.",
  noCode: "No code yet?",
  join: "Join the waitlist",
  problems: {
    code: "Your access code is missing, expired or no longer valid. Enter it again.",
    unavailable: "Sign-in isn't available right now. Try again in a few minutes.",
    failed: "Google sign-in didn't complete. Enter your code and try again.",
  },
} as const;

export type LoginProblem = keyof typeof LOGIN_COPY.problems;

export const ACCOUNT_COPY = {
  title: "Your account.",
  signedInAs: "Signed in as",
  signOut: "Sign out",
  note: "Syncing your people and facts across devices is coming next. Nothing is stored on our servers yet.",
} as const;
