-- Editions, invitations, bookings and payments in parts. Needs 20270101_people_and_messages.sql first.
-- Adds only; the Reunion's own tables carry on as they are.

-- One private link for each person, the same all year
alter table people add column if not exists token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

create table if not exists editions (
  id              uuid primary key default gen_random_uuid(),
  organiser_id    uuid not null references organisers(id) on delete cascade,
  theme           text not null default '',         -- what guests know the evening by
  about           text not null default '',         -- the theme in a sentence
  date            date not null,
  doors           text not null default '4pm',
  dinner          text not null default '7pm',
  venue           text not null default '',
  price_kobo      int  not null default 4500000 check (price_kobo > 0),
  deposit_kobo    int  not null default 1000000 check (deposit_kobo > 0 and deposit_kobo <= price_kobo),
  mains           jsonb not null default '[]',                  -- [{ name, note }]; the menu, shown before anyone pays
  serving         text not null default 'buffet' check (serving in ('buffet','choose')), -- help yourself, or choose a main ahead
  member_price_kobo int check (member_price_kobo > 0),           -- empty: members pay the same as everyone
  seats           int  not null default 20 check (seats > 0),
  guests_each     int  not null default 1 check (guests_each >= 0),
  opens_members   date,
  opens_waitlist  date,
  half_days       int  not null default 14,
  move_days       int  not null default 7,
  full_days       int  not null default 2,
  status          text not null default 'draft' check (status in ('draft','planned','open','closed')),
  created_at      timestamptz not null default now(),
  check (half_days >= move_days and move_days >= full_days and full_days >= 0)
);

create table if not exists passes (
  id            uuid primary key default gen_random_uuid(),
  organiser_id  uuid not null references organisers(id) on delete cascade,
  edition_id    uuid not null references editions(id) on delete cascade,
  person_id     uuid not null references people(id) on delete cascade,
  invited_by    uuid references people(id) on delete set null,
  line          text not null default '',          -- the member's own words
  answer        text not null default '' check (answer in ('','later','unsure')),
  later_id      uuid references editions(id) on delete set null,
  sent_at       timestamptz,
  created_at    timestamptz not null default now(),
  unique (edition_id, person_id)
);

create table if not exists bookings (
  id            uuid primary key default gen_random_uuid(),
  organiser_id  uuid not null references organisers(id) on delete cascade,
  edition_id    uuid not null references editions(id) on delete restrict,
  person_id     uuid not null references people(id) on delete restrict, -- money is involved: no quiet deletes
  status        text not null default 'started' check (status in ('started','reserved','released','moved')),
  price_kobo    int not null, deposit_kobo int not null,                 -- the terms they booked under
  half_days     int not null, move_days int not null, full_days int not null,
  share         text not null default '' check (share in ('','all','work','none')),
  topic         text not null default '',
  ask           text not null default '',
  prepared      boolean not null default false,
  main          text not null default '',          -- what they chose for dinner
  diet          text not null default '',          -- what they don't eat; cleared once the evening ends
  moved_from    uuid references bookings(id),
  started_at    timestamptz not null default now(),
  created_at    timestamptz not null default now()
);
create unique index if not exists one_live_booking on bookings(edition_id, person_id) where status in ('started','reserved');

create table if not exists payments (
  id            uuid primary key default gen_random_uuid(),
  organiser_id  uuid not null references organisers(id) on delete cascade,
  booking_id    uuid not null references bookings(id) on delete restrict,
  amount_kobo   int not null check (amount_kobo > 0),
  fee_kobo      int not null default 0,
  reference     text not null unique,
  status        text not null default 'pending' check (status in ('pending','paid')),
  paid_at       timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists payments_booking_idx on payments(booking_id);

alter table editions enable row level security;
alter table passes   enable row level security;
alter table bookings enable row level security;
alter table payments enable row level security;
revoke all on editions, passes, bookings, payments from anon, authenticated;
grant all on editions, passes, bookings, payments to service_role;

-- The 2027 dates, as drafts. Nothing shows to guests until an edition is set to Open.
insert into editions (organiser_id, date, venue, opens_members, opens_waitlist)
select o.id, v.date::date, v.venue, v.m::date, v.w::date
from organisers o, (values
  ('2027-03-28', 'The Sojourner by Genesis, Ikeja GRA', '2027-02-22', '2027-03-08'),
  ('2027-06-12', '', null, null),
  ('2027-10-01', 'The Sojourner by Genesis, Ikeja GRA', null, null)
) as v(date, venue, m, w)
where o.name = 'Nice2Meetya!' and not exists (select 1 from editions e where e.organiser_id = o.id);
