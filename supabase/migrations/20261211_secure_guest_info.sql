-- Guest code checked on the server; a guest sees only their own row, and only after entering tonight's code.
-- (check_guest_code and find_guest were created ahead of the page change; the revokes run after it is live.)
drop policy if exists guests_read on guests;
create policy guests_host_read on guests for select to authenticated using (is_host());
revoke select on guests from anon;
revoke select on events from anon;
grant select (id, edition, active, current_phase, current_round, current_prompt, table_count, created_at,
              timer_end, group_names, timer_ends_at, menti_active, menti_link, whatsapp_link,
              menti_presenter_link, spy_missions) on events to anon;
