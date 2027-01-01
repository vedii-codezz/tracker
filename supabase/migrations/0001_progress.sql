-- Anyone can read. Only one user, you, can write.
-- BEFORE RUNNING: replace the capital-letter placeholder below with your user id (see SUPABASE_SETUP.md).
-- Left unreplaced, this file fails and changes nothing.

create function public.is_owner() returns boolean
  language sql stable set search_path = ''
  as $$ select coalesce(auth.uid() = 'PASTE-YOUR-USER-ID-HERE'::uuid, false) $$;
-- the write rules call it
grant execute on function public.is_owner() to authenticated;

create table public.ticks (
  key text primary key check (key ~ '^([1-9]|[12][0-9]|3[0-9])-(dsa|cs|ai|goal)$'),
  done boolean not null
);

create table public.days (
  day date primary key,
  problems integer not null check (problems between 0 and 99),
  minutes integer not null check (minutes between 0 and 960),
  note text not null default '' check (char_length(note) <= 120)
);

alter table public.ticks enable row level security;
alter table public.days enable row level security;

-- Supabase grants everything to both roles by default, so take it back first.
revoke all on public.ticks, public.days from anon, authenticated;
grant select on public.ticks, public.days to anon, authenticated;
grant insert, update, delete on public.ticks, public.days to authenticated;

create policy "anyone reads" on public.ticks for select to anon, authenticated using (true);
create policy "owner inserts" on public.ticks for insert to authenticated with check (public.is_owner());
create policy "owner updates" on public.ticks for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "owner deletes" on public.ticks for delete to authenticated using (public.is_owner());

create policy "anyone reads" on public.days for select to anon, authenticated using (true);
create policy "owner inserts" on public.days for insert to authenticated with check (public.is_owner());
create policy "owner updates" on public.days for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "owner deletes" on public.days for delete to authenticated using (public.is_owner());
