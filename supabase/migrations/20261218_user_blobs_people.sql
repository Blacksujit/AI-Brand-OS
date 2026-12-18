-- Spec 034 slice 3: a third kind, "people" (the client-workspace list), stored under person_id 'me'.
-- Replaces the kind check on both tables. Existing rows are unchanged and all still satisfy the wider check.
do $$
declare
  t text;
  c text;
begin
  foreach t in array array['user_blobs', 'user_blobs_staging'] loop
    for c in
      select conname from pg_constraint
      where conrelid = ('public.' || t)::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%kind%'
    loop
      execute format('alter table public.%I drop constraint %I', t, c);
    end loop;
    execute format('alter table public.%I add constraint %I check (kind in (''vault'', ''voice'', ''people''))', t, t || '_kind_check');
  end loop;
end $$;
