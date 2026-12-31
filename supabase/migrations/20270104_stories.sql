-- What someone wrote about their work, kept beside the host's short version (people.work). Adds only.
alter table people add column if not exists story text not null default '';
update people set story = work where story = '' and work <> '';
