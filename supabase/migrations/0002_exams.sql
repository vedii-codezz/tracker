-- Exam date ranges. Run after 0001, which creates public.is_owner().

create table public.exams (
  first date not null,
  last date not null,
  primary key (first, last),
  check (last >= first)
);

alter table public.exams enable row level security;

revoke all on public.exams from anon, authenticated;
grant select on public.exams to anon, authenticated;
grant insert, update, delete on public.exams to authenticated;

create policy "anyone reads" on public.exams for select to anon, authenticated using (true);
create policy "owner inserts" on public.exams for insert to authenticated with check (public.is_owner());
create policy "owner updates" on public.exams for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "owner deletes" on public.exams for delete to authenticated using (public.is_owner());
