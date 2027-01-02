-- Some members have left the country. They stay on the list, in a group of their own.
alter table people drop constraint if exists people_area_check, add constraint people_area_check check (area in ('','Mainland','Island','Outside Lagos','Abroad'));
