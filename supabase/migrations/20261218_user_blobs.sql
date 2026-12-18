-- Spec 034: what a signed-in user keeps on the server (vault and voice, per person). Production and staging each get a table.
-- A user reaches only their own rows: Row Level Security with auth.uid(). anon gets nothing. The service-role key is not used for these.
create table if not exists public.user_blobs (
  user_id    uuid not null references auth.users (id) on delete cascade,
  person_id  text not null check (person_id ~ '^[a-z0-9-]{1,64}$'),
  kind       text not null check (kind in ('vault', 'voice')),
  body       jsonb not null check (jsonb_typeof(body) = 'object' and pg_column_size(body) <= 262144),
  version    integer not null default 1 check (version >= 1),
  updated_at timestamptz not null default now(),
  primary key (user_id, person_id, kind)
);

create table if not exists public.user_blobs_staging (like public.user_blobs including all);
alter table public.user_blobs_staging
  add constraint user_blobs_staging_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade;

alter table public.user_blobs enable row level security;
alter table public.user_blobs_staging enable row level security;

revoke all on public.user_blobs, public.user_blobs_staging from anon;
grant select, insert, update, delete on public.user_blobs, public.user_blobs_staging to authenticated;

create policy user_blobs_own on public.user_blobs
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy user_blobs_staging_own on public.user_blobs_staging
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
