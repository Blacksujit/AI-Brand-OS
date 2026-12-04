# 05 - How to find 50 target founders this week

Goal: 50 qualified technical founders of developer-facing products by end of day 3 (Mon 12-07), about 17 per day. No names in this file; you find them yourself.

Manual only. Do not scrape, and do not use browser automation or bulk-export tools on X, LinkedIn, GitHub or Product Hunt. Platforms prohibit this and it risks your account (research 03; check each site's terms [VERIFY]). Typing queries into the normal search box and reading results is fine.

Time: about 5 minutes per qualified row. 50 rows is about 4 hours total. Plan 60 min/day on day 1, 2 and 3 in the calendar, plus the rest on the edges.

## Who counts as a target (research 01: segment 1)

Technical founder or solo founder of a product whose users are developers (dev tool, API, SDK, CLI, open-source project with a commercial side, AI tooling for developers).

### Qualification score (1 point each, need at least 4 of 6 to add to the list)

1. Founder (or one of 1-3 founders), not a large company's marketing team.
2. Product's users are developers.
3. Shipped something public in the last 14 days (release, changelog entry, launch post). This matches research 01's validation plan.
4. Posts publicly on X or LinkedIn but not often (gaps of days or weeks suggest the pain).
5. Has a public repo or public changelog you can read for a sample.
6. Appears reachable: DMs open, or active in replies.

### Disqualify

- Agencies, ghostwriters, or other tools selling to the same people. (Research 01 notes IH commenters suggested selling to ghostwriters; that is a later experiment, not this week.)
- Anyone whose profile says no DMs or no solicitation.
- Anyone who already posts daily with a clear distinctive voice (little pain).
- Anything where you can't find a real, specific recent thing to reference.

## Where and what to search

### X (search box, "Latest" tab)

Operators are standard X search syntax [VERIFY they still work]:

- `"just shipped" (CLI OR SDK OR API) -filter:replies since:2026-11-20`
- `"changelog" ("v0." OR "v1.") -filter:replies since:2026-11-20`
- `"building in public" (devtool OR "developer tool" OR open source) since:2026-11-20`
- `"launched" ("open source" OR "open-source") (maintainer OR founder) since:2026-11-20`
- `"I built" (library OR framework OR plugin) since:2026-11-20 min_replies:1`
- Look at who replies to dev-tool accounts' launch posts.

Open the profile and read the last 10 posts. Note the specific shipped thing.

### LinkedIn (search box, People and Posts filters)

- Posts, filter "Past 2 weeks": `"we just released"`, `"new release" developers`, `"changelog"`, `"open source" launch founder`
- People: titles "Founder" or "Co-founder" + keywords "developer tools", "API", "open source", "SDK", "DevOps". Use filters for location if useful.
- Look at who engages on dev-tool launch posts.

LinkedIn restricts heavy searching on free accounts [VERIFY]. Stop when it stops you; do not use workarounds.

### GitHub (search at github.com/search)

- Repos: `topic:developer-tools pushed:>2026-11-20 stars:50..3000`
- Repos: `topic:cli pushed:>2026-11-20 stars:100..5000`
- Releases: open a promising repo and read Releases and the changelog file.
- Check the owner or organisation profile for an X or LinkedIn link, or a website with the founder's name.
- Only use contact details people have chosen to display publicly on their profile. Do not scrape emails from commits. Contacting people by DM on their linked social account is the path in this plan.

### Product Hunt

- Browse Developer Tools category, Newest/Launched last 2 weeks. Open maker profiles, check X/LinkedIn links.
- Look at "Makers" on launches with a visible changelog or docs.

### Peerlist

- Launchpad and project listings from the last two weeks, filter to developer tools. Peerlist has an India-heavy developer base (research 03), which helps for the Rs 4,999 India price.
- Check project pages for links to the repo and the founder's other profiles.

### Indie Hackers (extra)

- Newest products with developers as the audience; founders post build logs, which you can reference.

## Daily routine (days 1-3)

1. 30 min X, 15 min GitHub, 10 min Product Hunt/Peerlist, 5 min LinkedIn.
2. Qualify each candidate with the 6-point score. Add to the sheet only if >= 4.
3. For each, write the one specific recent thing you'll reference. If you can't, don't add.
4. Mark channel to use first: X DM if DMs open, else LinkedIn.

## Tracking sheet template

Create it in Google Sheets or a CSV. One row per person. Columns:

```
id,added_date,platform_found,handle_or_url,role,product_one_line,recent_thing_to_reference,repo_or_changelog_url,score_0_6,channel,dm1_date,dm1_reply,sample_offered,sample_sent_date,sample_reaction,followup1_date,followup2_date,pack_offered,pack_paid,amount,notes,do_not_contact
```

Keep handles and names only in your own private sheet, never in this repo. Do not commit the sheet.

Column notes:

- `score_0_6`: the qualification score.
- `dm1_reply`: yes/no/none/negative.
- `sample_reaction`: sounds like me / close / not me / no reply. Keep their exact words if they give feedback (with permission to quote, never publicly attribute them).
- `pack_paid`: y/n.
- `do_not_contact`: y if they asked you to stop.

## Weekly targets

| Day | Rows added | Cumulative | DMs sent |
|---|---|---|---|
| Sat 12-05 | 20 | 20 | 0 |
| Sun 12-06 | 15 | 35 | 10 |
| Mon 12-07 | 15 | 50 | 15 |
| Tue 12-08 | refill if needed | 50+ | 15 |
| Wed 12-09 | | | follow-ups |

If after 50 rows fewer than 30 are strong matches, keep searching until you have 30 that score 5 or 6. The 3-of-30 pass bar in 07-metrics.md is calculated on these.
