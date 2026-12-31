-- Practice: each host has a space of their own with made-up people, kept apart from the real list.
alter table organisers add column if not exists practice_for text;
create unique index if not exists organisers_practice_for on organisers(practice_for);

-- Everyone in a practice space has a link that says so, which is how their page knows nothing on it is real
create or replace function people_token() returns trigger language plpgsql set search_path = pg_catalog as $$
begin
  if coalesce(new.token, '') = '' then
    new.token := (case when exists (select 1 from public.organisers o where o.id = new.organiser_id and o.practice_for is not null) then 'practice-' else '' end) || public.short_token(new.name);
  end if;
  return new;
end $$;

-- A real payment always starts as pending. In a practice space it can't, so Paystack is never reached.
create or replace function no_practice_money() returns trigger language plpgsql set search_path = pg_catalog as $$
begin
  if new.status = 'pending' and exists (select 1 from public.organisers o where o.id = new.organiser_id and o.practice_for is not null) then
    raise exception 'No real payments in practice';
  end if;
  return new;
end $$;
drop trigger if exists no_practice_money on payments;
create trigger no_practice_money before insert or update on payments for each row execute function no_practice_money();
revoke all on function people_token(), no_practice_money() from public, anon, authenticated;
grant execute on function people_token(), no_practice_money() to service_role;
