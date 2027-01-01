-- An after-room post that is simply news from us
alter table posts drop constraint if exists posts_kind_check;
alter table posts add constraint posts_kind_check check (kind in ('question','member','help','together','news'));
