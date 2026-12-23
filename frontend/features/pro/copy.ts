import { calendarDay } from "@/features/auth/copy";

/** The "Turn on Pro" page (spec 037), where buyers go after paying. */
export const TURN_ON_COPY = {
  title: "Turn on Pro",
  intro: "Paste the license key from your Gumroad receipt.",
  label: "License key or Pro code",
  button: "Turn on Pro",
  needKey: "Paste your key first.",
  checking: "Checking your key…",
  checkingSaved: "Checking the key saved in this browser…",
  where: {
    question: "Where is my key?",
    gumroad: "Open the receipt email from Gumroad and press its button. Copy the license key shown on the page that opens.",
    upi: "Paid our UPI ID? Your Pro code is in the email we send once we match your payment.",
  },
  on: {
    title: "Pro is on",
    line: (expiresOn: string | null, remaining: number) =>
      `${expiresOn ? `Until ${calendarDay(expiresOn)}. ` : ""}${remaining} ${remaining === 1 ? "post" : "posts"} left.`,
    firstPost: "Write your first post",
    nextPost: "Write a post",
    otherDevice: "On another device or browser, open this page and paste the same key.",
    differentKey: "Use a different key",
  },
  refused: {
    unknown: "That key isn't valid. Copy the whole license key from your receipt and paste it again.",
    ended: "The Pro period on that key has ended.",
    usedUp: "Every post on that key is used.",
    unavailable: "We couldn't check your key just now. Try again.",
  },
  /** The key is good, but private browsing or a setting stops this browser from keeping it. */
  notSaved: "Your key works, but this browser won't save it. Leave private browsing or allow site data, then try again.",
  savedKeyDone: "The key saved in this browser no longer gives you Pro. Paste a new one.",
  payAgain: "Get Pro again",
} as const;
