-- One list of people (waitlist, invited, attended) and the messages sent to them.
-- Adds new tables only; nothing the live site uses is changed or removed.
-- Every row belongs to an organiser, so a licensee's people can never mix with ours.

create table if not exists organisers (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  created_at  timestamptz not null default now()
);
insert into organisers (name) values ('Nice2Meetya!') on conflict (name) do nothing;

alter table hosts add column if not exists organiser_id uuid references organisers(id);
update hosts set organiser_id = (select id from organisers where name = 'Nice2Meetya!') where organiser_id is null;

create table if not exists people (
  id            uuid primary key default gen_random_uuid(),
  organiser_id  uuid not null references organisers(id) on delete cascade,
  name          text not null,
  phone         text not null,                       -- 234XXXXXXXXXX
  email         text not null default '',
  status        text not null default 'waitlist' check (status in ('waitlist','invited','attended')),
  work          text not null default '',
  help          text not null default '',            -- what people come to them for
  meet          text not null default '',            -- who they would like to meet
  area          text not null default '' check (area in ('','Mainland','Island','Outside Lagos')),
  came_through  text not null default '',
  note          text not null default '',
  attended      jsonb not null default '[]',         -- [{ "label": "The Reunion", "date": "2026-12-29" }]
  no_invites    boolean not null default false,
  asked_at      timestamptz,                         -- they asked for an invitation or their link, and are waiting
  created_at    timestamptz not null default now(),
  unique (organiser_id, phone)
);

create table if not exists messages (
  id            uuid primary key default gen_random_uuid(),
  organiser_id  uuid not null references organisers(id) on delete cascade,
  title         text not null,
  body          text not null,
  updated_at    timestamptz not null default now()
);

create table if not exists message_sends (
  id            uuid primary key default gen_random_uuid(),
  organiser_id  uuid not null references organisers(id) on delete cascade,
  person_id     uuid not null references people(id) on delete cascade,
  title         text not null default '',
  body          text not null,
  channel       text not null check (channel in ('whatsapp','email')),
  sent_by       text not null default '',
  sent_at       timestamptz not null default now()
);
create index if not exists message_sends_person_idx on message_sends(person_id, sent_at desc);

-- Closed to the browser, like the registration tables. Everything goes through the people function.
alter table organisers    enable row level security;
alter table people        enable row level security;
alter table messages      enable row level security;
alter table message_sends enable row level security;
revoke all on organisers, people, messages, message_sends from anon, authenticated;
grant all on organisers, people, messages, message_sends to service_role;

-- Bring the alumni across. Safe to run again.
insert into people (organiser_id, name, phone, status, note, created_at)
select o.id, a.name, a.phone, 'attended', a.note, a.created_at
from alumni a cross join (select id from organisers where name = 'Nice2Meetya!') o
on conflict (organiser_id, phone) do nothing;

-- Those with a paid seat at the Reunion came to it, and gave an email
update people p set
  email = case when p.email = '' then r.email else p.email end,
  work = case when p.work = '' then r.about else p.work end,
  attended = '[{"label":"The Reunion","date":"2026-12-29"}]'::jsonb
from reg_registrations r join reg_editions e on e.id = r.edition_id
where e.slug = 'ix' and r.status = 'paid' and r.phone = p.phone and p.attended = '[]'::jsonb;
