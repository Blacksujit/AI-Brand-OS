/**
 * Word lists for finding names (spec 003 research R4). Data only; extend freely.
 * Joined with the shared stopword lists in lib/sources/defaults.ts.
 */

/** Lowercase words that often open a sentence capitalised without being a name. */
export const SOURCE_SENTENCE_START: readonly string[] = [
  "after", "again", "also", "and", "another", "anyway", "back", "because", "before", "but", "during", "each",
  "every", "everyone", "everything", "finally", "first", "here", "here's", "honestly", "imagine", "instead", "last",
  "lesson", "less", "let", "let's", "looking", "many", "maybe", "more", "most", "next", "nobody", "none", "nothing",
  "once", "one", "people", "result", "results", "second", "signup", "signups", "since", "small", "so", "some", "someone", "something",
  "sometimes", "start", "still", "stop", "that's", "then", "there", "there's", "these", "they", "this", "those",
  "three", "today", "tomorrow", "turns", "two", "what", "what's", "when", "where", "which", "while", "who", "why",
  "with", "within", "without", "yesterday", "yet",
  // Work words missing from the SCOWL common list (common-words.ts).
  "fintech", "offboarding", "onboarded", "onboarding", "roadmap", "roadmaps", "standup", "standups", "startup",
  "startups", "upsell", "workflow", "workflows",
];

export const SOURCE_DAYS: readonly string[] = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  "Mon", "Tue", "Tues", "Wed", "Thu", "Thurs", "Fri", "Sat", "Sun",
];

export const SOURCE_MONTHS: readonly string[] = [
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November",
  "December", "Jan", "Feb", "Mar", "Apr", "Jun", "Jul", "Aug", "Sep", "Sept", "Oct", "Nov", "Dec",
];

/** Exact-case acronyms and abbreviations common in work posts. */
export const SOURCE_ACRONYMS: readonly string[] = [
  "AI", "API", "APIs", "ARR", "B2B", "B2C", "CEO", "CFO", "COO", "CTO", "CMO", "CRM", "CSV", "DM", "DMs", "EOD",
  "ETA", "EU", "FAQ", "GTM", "HR", "IPO", "KPI", "KPIs", "LLM", "LLMs", "MRR", "MVP", "NPS", "OK", "OKR", "OKRs",
  "PDF", "PM", "PMs", "PR", "PRs", "Q1", "Q2", "Q3", "Q4", "QA", "ROI", "SaaS", "SEO", "SLA", "SQL", "TL;DR",
  "UI", "UK", "US", "USA", "UX", "VC", "VCs", "VP",
];

/** Exact-case platform and tool names that say nothing about who or what the post is about. */
export const SOURCE_PLATFORMS: readonly string[] = [
  "LinkedIn", "X", "Twitter", "Threads", "Instagram", "Facebook", "YouTube", "TikTok", "Reddit", "Google", "Slack",
  "Notion", "GitHub", "ChatGPT", "Claude", "Gemini", "Zoom", "Excel", "Figma", "Jira", "WhatsApp", "Gmail",
];

/** The pronoun "I" and its contractions. */
export const SOURCE_PRONOUNS: readonly string[] = ["I", "I'm", "I’m", "I've", "I’ve", "I'd", "I’d", "I'll", "I’ll"];
