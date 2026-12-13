export const WAITLIST_PAGE_COPY = {
  title: "Say it plain. Early invites are going out.",
  sub: "Paste a draft. Plainspoke marks the generic phrases, asks what really happened, and rewrites from your details. Leave your email and we'll send your invite.",
  emailLabel: "Your email",
  noteLabel: "What do you post about? (optional)",
  notePlaceholder: "Pricing lessons for freelance designers",
  submit: "Join the waitlist",
  sending: "Joining...",
  doneTitle: "You're on the list.",
  doneBody: "We'll email you when your invite is ready. Nothing else, no newsletter.",
  privacy: "We use your email only to send your invite. It stays with us, and we delete it if you ask.",
  noteCount: (n: number, max: number) => `${n}/${max}`,
} as const;
