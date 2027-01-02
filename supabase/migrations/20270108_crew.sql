-- The crew: up to three people who help on the night, each with a private link of their own.
create table if not exists crew (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  name text not null, phone text not null,
  job text not null check (job in ('arrivals','games','photos','arrivals+games')),
  token text not null unique default '', created_at timestamptz not null default now(),
  unique (organiser_id, phone)
);
drop trigger if exists crew_token on crew;
create trigger crew_token before insert on crew for each row execute function people_token(); -- the same kind of link guests have
create table if not exists crew_log ( -- who came, and what they've done
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  edition_id uuid not null references editions(id) on delete cascade,
  crew_id uuid not null references crew(id) on delete cascade,
  here_at timestamptz, done jsonb not null default '[]',
  unique (edition_id, crew_id)
);
alter table editions add column if not exists host_done jsonb not null default '[]';
do $$ declare t text; begin
  foreach t in array array['crew','crew_log'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant all on %I to service_role', t);
  end loop;
end $$;
