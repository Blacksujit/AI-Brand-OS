/** What the user reads when a brief isn't written. Data only; one line each: what was wrong, what to do. */
export const BRIEF_MESSAGES = {
  needsPro: "The Monday brief is part of Pro. Enter your Pro code to write this post.",
  unknownCode: "That access code isn't valid. Copy it again from Gumroad or the email we sent you.",
  expiredCode: "This code's Pro period has ended. Pay for another to keep writing briefs.",
  codeCheck: "We couldn't check your code just now. Try again in a minute.",
  usedUp: "You've used every post on this code.",
  thin: "That's not enough to write from without making things up. Add a detail or two.",
  junk: "We couldn't read these answers as sentences. Write them the way you'd tell a friend.",
  abuse: "We don't write posts that attack people. Tell us what happened instead.",
  offline: "The writer is offline right now. Try again soon. This didn't use a post.",
  busy: "We're busy right now. Try again in a minute. This didn't use a post.",
  dailyLimit: "We've reached our writing limit for today. Try again tomorrow. This didn't use a post.",
  failed: "The post didn't come out right. Try once more. This didn't use a post.",
} as const;
