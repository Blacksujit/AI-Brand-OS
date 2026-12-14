-- Spec 029 (ADR-029-1): staging's own copy of the waitlist, so test sign-ups never reach the real list.
-- Same columns, defaults and checks as waitlist_signups; written only by our server with the service-role key.
create table if not exists public.waitlist_signups_staging (like public.waitlist_signups including all);

alter table public.waitlist_signups_staging enable row level security;
revoke all on public.waitlist_signups_staging from anon, authenticated;
