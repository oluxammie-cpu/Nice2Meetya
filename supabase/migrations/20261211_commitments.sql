-- 2027 commitments: words are locked in the writer's browser; only scrambled text is stored.
create table if not exists commitments (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references reg_registrations(id) on delete cascade,
  edition_id uuid not null references reg_editions(id),
  token text not null unique, email text not null, first_name text not null,
  ciphertext text, iv text, written_at timestamptz, invited_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists checkin_rounds (id uuid primary key default gen_random_uuid(), label text not null, sent_at timestamptz not null default now());
create table if not exists commitment_checkins (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null references commitments(id) on delete cascade,
  round_id uuid not null references checkin_rounds(id) on delete cascade,
  score int not null check (score between 1 and 5), note_cipher text, note_iv text,
  created_at timestamptz not null default now(), unique (commitment_id, round_id)
);
alter table commitments enable row level security;
alter table checkin_rounds enable row level security;
alter table commitment_checkins enable row level security;
revoke all on commitments, checkin_rounds, commitment_checkins from anon, authenticated;
