# 021 Waitlist ref source (one page)

Status: built, awaiting merge.

## Why
Founder posts the waitlist link in different places (LinkedIn posts, comments, DMs). Without a tag we cannot tell which one brings signups, so the 90/10 plan cannot learn what works.

## Behaviour
- `/waitlist?ref=li-post-1` stores `source = li-post-1` on the signup row.
- No `ref`, or a bad one, stores nothing extra: the table default `web` applies. A bad tag never blocks a signup and never returns an error.
- Valid tag: `[a-z0-9_-]`, starts with a letter or digit, 1 to 32 chars, lowercased.

## Rules
- Tags name a channel or post, never a person. Do not put someone's name in a `ref`.
- The `ref` is not logged. Logs keep outcomes only, as before.
- No new table, no migration: `waitlist_signups.source` already exists (default `web`).

## Files
`lib/waitlist/email.ts` (parseRef), `handler.ts`, `store.ts`, `client.ts`, `features/waitlist/components/WaitlistForm.tsx`, and their tests.

## Not covered
A repeat email keeps its first source (duplicates are ignored by design). Counts per source come from the weekly counts script (P2).
