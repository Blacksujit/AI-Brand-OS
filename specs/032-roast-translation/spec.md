# 032 The roast summary must not change the post's facts (V1.1.1)

Status: APPROVED 2026-12-18 by the founder: T1 + T2; a dropped summary hides the block.
Source: staging and production roasts run 2026-12-18 during the 031 T7 check and for this spec.

## 1. Problem
Under every model roast, the result shows **"What it actually says:"** followed by the model's `translation`: a one-line
summary of the user's own post. Two of seven model summaries (staging, 2026-12-18) changed a fact the post stated:

| Post said | Summary said |
|---|---|
| "replies doubled from 6 to 12 per post" (LinkedIn) | "I tweeted about engagement advice and went from six views to twelve." |
| same post | "...went from six comments to twelve." |

The other five kept the facts; two of those paraphrased loosely ("simpler updates") but changed nothing checkable.

This is a bug, not a feature. The label claims to state what the user wrote, and Plainspoke's promise is "uses only what you
told us". A paying test user who sees their own post misreported has a reason to distrust the rest of the result.

## 2. Cause (reproduced, not assumed)
- `lib/prompts/roast.ts` asks for a translation that is "plain and a bit deadpan" and gives no rule about facts.
- `lib/roast/roaster.ts` runs the roast at temperature 0.9, chosen for funny lines. The same call writes the summary.
- `lib/roast/core.ts` checks only that the translation is a non-empty string. Nothing compares it with the post, unlike the
  judge's quotes, which are dropped when they are not in the post (spec 015).

## 3. Change
**T1. Prompt rule.** The translation line in the roast prompt becomes: keep the post's own facts; use only numbers, platforms
and metric words the post uses; add nothing. The rule is an exported constant, as `ROAST_WORD_RULE` is, so a test can check it is in
the prompt. The headline and the roast lines keep their tone. Temperature stays at 0.9 (it is what makes the roast lines funny).

**T2. Fact guard (the real fix: prompts are not guarantees).** Before a roast is returned, the translation is checked
against the post. It is **dropped** (the result simply shows no "What it actually says" block, as a rule-only roast already
does) when it contains:
- a number, as digits or as an English number word (zero to twenty, the tens, hundred, thousand, lakh, crore, million,
  billion), whose value is not in the post; or
- a platform word (LinkedIn, X, Twitter, tweet, Threads, Instagram, Facebook, YouTube, Substack, newsletter) or a metric word (views, likes,
  comments, replies, followers, impressions, reposts, shares, clicks, connections, subscribers) whose stem is not in the post.

Dropping is used instead of retrying: a retry spends a second model call per roast for one line of text. The lists live in
a separate words module, as the other word lists do. The check is pure and runs on the server, before the share token is signed.

## 4. Not in scope
The roast lines and headline (they quote the post and are already checked), scoring, the rewrite, tracing, prices.
Paraphrase quality beyond these facts, for example "simpler updates" for "say one thing that happened, with a number", is not checked.

## 5. Acceptance
- Unit tests, written first and failing on today's code: both summaries in section 1 are dropped; the five faithful ones from
  2026-12-18 are kept; number words and digits match ("six" = "6", "4 lakh" = "4 lakh"); a post that says "tweet" may be
  summarised with "tweeted".
- Measurement before and after, on staging: the same 6 public posts (3 from section 1's runs, 3 new: generic, mixed, specific), 3 roasts each
  (18 calls). Count summaries that change a fact, read by hand, and summaries the guard drops. Pass: no shown summary
  changes a fact; the guard drops at most 1 in 6 summaries (otherwise the prompt rule is not working and the block mostly disappears).
- npm test, lint, typecheck, build pass. Staging check at 390 px: a roast with a dropped summary shows no empty label.

## 6. Founder questions
1. Approve T1 + T2 as written? (One yes covers both.)
2. When the guard drops a summary, should the block disappear (proposed), or show a fixed line such as "Your post, minus the filler,
   is below"?
