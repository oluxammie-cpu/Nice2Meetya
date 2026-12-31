-- Short personal links: /me/anaze-k7m2xq9prt in place of 64 random characters.
-- The part after the name is random, at least 10 characters from 32 (about 10^15 possibilities), so nobody can guess one.
create or replace function short_token(full_name text) returns text language plpgsql volatile set search_path = pg_catalog as $$
declare
  abc constant text := 'abcdefghijkmnpqrstuvwxyz23456789'; -- no l, o, 0 or 1
  who text := left(regexp_replace(lower(normalize(split_part(btrim(coalesce(full_name, '')), ' ', 1), NFD)), '[^a-z]', '', 'g'), 16);
  raw bytea := uuid_send(gen_random_uuid());
  bits bytea := substring(raw from 1 for 6) || substring(raw from 10 for 7); -- the bytes of a uuid that are wholly random
  code text := '';
begin
  if length(who) < 2 then who := 'guest'; end if;
  for i in 0..greatest(10, 15 - length(who)) - 1 loop code := code || substr(abc, get_byte(bits, i) % 32 + 1, 1); end loop;
  return who || '-' || code;
end $$;

create or replace function people_token() returns trigger language plpgsql set search_path = pg_catalog as $$
begin
  if coalesce(new.token, '') = '' then new.token := public.short_token(new.name); end if;
  return new;
end $$;
revoke all on function short_token(text), people_token() from public, anon, authenticated;
grant execute on function short_token(text), people_token() to service_role;

alter table people alter column token set default '';
drop trigger if exists people_token on people;
create trigger people_token before insert on people for each row execute function people_token();

-- No link had been sent when this ran, so everyone gets a short one
update people set token = short_token(name) where token ~ '^[0-9a-f]{64}$';
