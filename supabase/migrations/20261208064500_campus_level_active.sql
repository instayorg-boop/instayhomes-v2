-- Active is per campus (we may serve one campus of a university and not another).
-- A university shows publicly when at least one of its campuses is active.
alter table public.campuses add column if not exists active boolean not null default false;
update public.campuses c set active = true
  from public.universities u where u.id = c.university_id and u.active;
alter table public.universities drop column if exists active;

insert into public.universities (id, name, short, city, logo) values
 ('dmi-seu','DMI-St. Eugene University','DMI-SEU','Lusaka','')
on conflict (id) do nothing;
insert into public.campuses (id, university_id, name, city, lat, lng) values
 ('dmi-seu-woodlands','dmi-seu','Woodlands (Nyatwa Road)','Lusaka',-15.4400,28.3100),
 ('dmi-seu-chibombo','dmi-seu','Great North Road, 9 Miles','Chibombo',-14.6600,28.0750),
 ('dmi-seu-chipata','dmi-seu','Chipata','Chipata',-13.6400,32.6500)
on conflict (id) do nothing;
