-- The evening itself and everything between evenings. Needs the two before it. Adds only.
alter table editions add column if not exists stage text not null default '' check (stage in ('','doors','word','moments','tables','topics','pairs','dinner','stories','fishbowl','toast','promise','closing','done'));
alter table editions add column if not exists run jsonb not null default '["doors","tables","topics","pairs","dinner","closing"]'; -- the running order
alter table editions add column if not exists stage_at timestamptz;
alter table editions add column if not exists kit jsonb not null default '{}';          -- the questions, This or That pairs and spy missions
alter table editions add column if not exists item_no int not null default 0;           -- which pair, moment or story is up
alter table editions add column if not exists reveal boolean not null default false;    -- the answer to a guess is showing
alter table editions add column if not exists notice text not null default '';          -- a line for every phone and the room's screen
alter table editions add column if not exists screen_key text not null unique default left(gen_random_uuid()::text, 8); -- short enough to type on a TV
alter table editions add column if not exists links jsonb not null default '{}';        -- playlist and after-room
alter table editions add column if not exists asking jsonb;                             -- a question the host has put to the room
alter table editions add column if not exists timer_ends_at timestamptz;
alter table bookings add column if not exists mission int;                              -- which spy mission is theirs, if any
alter table editions add column if not exists table_topics jsonb not null default '[]';
alter table bookings add column if not exists arrived_at timestamptz;
alter table bookings add column if not exists later_topic text not null default '';
alter table bookings add column if not exists ask_read boolean not null default false;

create table if not exists seats ( -- who sat at which small table, in which round
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  edition_id uuid not null references editions(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  round int not null check (round in (1,2)),
  table_no int not null check (table_no > 0),
  unique (edition_id, round, person_id)
);
create table if not exists wishes ( -- who they would have liked more time with; never shown to anyone
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  edition_id uuid not null references editions(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  other_id uuid references people(id) on delete cascade, -- empty: answered, but chose no one
  unique nulls not distinct (edition_id, person_id, other_id)
);
create table if not exists bonds ( -- what came of meeting someone; the host sees totals only
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  other_id uuid not null references people(id) on delete cascade,
  what text not null check (what in ('touch','business','advice','referral')),
  unique (person_id, other_id)
);
create table if not exists answers ( -- votes, words, guesses and stories; one each, and changeable
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  edition_id uuid not null references editions(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  key text not null, value text not null,
  unique (edition_id, person_id, key)
);
create table if not exists promises ( -- a private commitment, scrambled on the person's own phone; we never hold the key
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  edition_id uuid not null references editions(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  lead text not null default '', cipher text not null, iv text not null,
  progress int check (progress between 1 and 5),
  written_at timestamptz not null default now(),
  unique (edition_id, person_id)
);
create table if not exists coffees (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  edition_id uuid not null references editions(id) on delete cascade,
  date date, at_time text not null default '', place text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists coffee_people (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  coffee_id uuid not null references coffees(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  answer text not null default '' check (answer in ('','yes','no')),
  unique (coffee_id, person_id)
);
create table if not exists plans ( -- the host's own calendar entries, and what they changed on the ones worked out for them
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  key text not null default '',
  date date, title text not null default '', done boolean not null default false
);
create unique index if not exists plans_key on plans(organiser_id, key) where key <> '';
create table if not exists posts ( -- the after-room
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  date date not null, kind text not null check (kind in ('question','member','help','together')),
  body text not null default '', posted_at timestamptz, replies int check (replies >= 0),
  unique (organiser_id, date)
);
create table if not exists headings ( -- topics grouped, and how the poll went
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  name text not null, votes int check (votes >= 0),
  created_at timestamptz not null default now()
);
create table if not exists topics (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references organisers(id) on delete cascade,
  person_id uuid references people(id) on delete set null,
  booking_id uuid unique references bookings(id) on delete set null,
  heading_id uuid references headings(id) on delete set null,
  words text not null, created_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['answers','promises','seats','wishes','bonds','coffees','coffee_people','plans','posts','headings','topics'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant all on %I to service_role', t);
  end loop;
end $$;

-- Start the 2027 evenings with the playlist and after-room links used at the 2026 Reunion
alter table reg_editions add column if not exists live_links jsonb; -- already there on the live site
update editions e set links = l.links
from (select jsonb_strip_nulls(jsonb_build_object('playlist', nullif(live_links->>'playlist',''), 'afterroom', nullif(live_links->>'afterroom',''))) as links
      from reg_editions where live_links is not null order by created_at desc limit 1) l
where e.links = '{}' and l.links <> '{}';
