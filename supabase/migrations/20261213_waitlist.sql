-- Spec 017: waitlist. Written only by our server with the service-role key (RLS on, no policies, no anon grants).
create table if not exists public.waitlist_signups (
  id         bigint generated always as identity primary key,
  email      text        not null,
  note       text,
  source     text        not null default 'web',
  created_at timestamptz not null default now(),
  constraint waitlist_email_lower check (email = lower(email)),
  constraint waitlist_email_len   check (char_length(email) between 3 and 254),
  constraint waitlist_note_len    check (note is null or char_length(note) <= 200),
  constraint waitlist_email_key   unique (email)
);

alter table public.waitlist_signups enable row level security;
revoke all on public.waitlist_signups from anon, authenticated;
