-- What the numbers are counted from: every evening there has been, who brought each person, and what dinner cost.
alter table organisers add column if not exists history jsonb not null default '[]'; -- evenings from before the site: [{label, date, listed: [people on the guest list]}]
alter table people add column if not exists brought_by uuid references people(id) on delete set null;
alter table people add column if not exists came_how text not null default '' check (came_how in ('','person','us','asked','unknown'));
alter table people add column if not exists history_at timestamptz; -- when a host last confirmed this person's evenings
alter table editions add column if not exists food_kobo bigint check (food_kobo >= 0);
