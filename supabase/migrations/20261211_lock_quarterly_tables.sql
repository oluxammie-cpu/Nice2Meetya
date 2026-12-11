-- Quarterly-night tables: anyone may read (the guest page needs it); only signed-in hosts may change anything.
create or replace function public.is_host() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from hosts where email = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;
grant execute on function public.is_host() to anon, authenticated;

alter table events enable row level security;
drop policy if exists "Public read active events" on events;
drop policy if exists "Public update active events" on events;
create policy events_read on events for select using (true);
create policy events_host_write on events for all to authenticated using (is_host()) with check (is_host());

alter table guests enable row level security;
drop policy if exists "Insert guests" on guests;
drop policy if exists "Update guests" on guests;
drop policy if exists "Delete guests" on guests;
drop policy if exists "Read guests" on guests;
create policy guests_read on guests for select using (true);
create policy guests_host_write on guests for all to authenticated using (is_host()) with check (is_host());

alter table event_archives enable row level security;
create policy archives_host on event_archives for all to authenticated using (is_host()) with check (is_host());

revoke insert, update, delete, truncate on events, guests from anon;
revoke all on event_archives from anon;
grant select on events, guests to anon, authenticated;
grant insert, update, delete on events, guests, event_archives to authenticated;
grant select on event_archives to authenticated;

-- Retire the old shared host password
update events set host_code = upper(substr(md5(random()::text), 1, 8));
