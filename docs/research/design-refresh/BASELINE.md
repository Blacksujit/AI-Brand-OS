# Baseline before design refresh 020 (captured 2026-12-13, live plainspoke.sujit.top)

## Waitlist (Supabase waitlist_signups, count only, no emails read)
- 3 rows total, all created 2026-12-13 (11:55 to 12:50 UTC). The first two were created within a minute and were not confirmed as the founder's. Real signups so far: unknown, treat as 0 to 3.
- Visits: unknown. No content-free analytics are configured that we can read, so conversion rate cannot be computed. After PR b, compare row counts per day only, and count sample taps if we add a content-free counter (not in this spec).

## Lighthouse, mobile emulation, Chrome DevTools, no network throttling
| Page | Accessibility | Best practices | SEO |
|---|---|---|---|
| / | 100 | 100 | 100 |
| /waitlist | 100 | 100 | 100 |
| /pricing | 100 | 100 | 100 |
Agentic Browsing category (llms.txt, ARD manifest) scores 50 to 100: not part of this work.

## Load (trace, cold cache, no throttling, desktop-sized run)
| Page | LCP | TTFB | CLS |
|---|---|---|---|
| / | 1906 ms | 436 ms | 0.00 |
| /waitlist | 2789 ms | 482 ms | 0.00 |
Most of LCP is render delay (1.5 to 2.3 s), not network. Lighthouse performance score was not available from this tool; these are the numbers to beat or match.

## Pass bar for the refresh
Accessibility stays 100 on the three pages, CLS stays 0.00, LCP on / and /waitlist no worse than +300 ms over the numbers above, same method.
