-- Universities get an "active" flag: Instayhomes operates there. Inactive universities still exist and
-- can have listings assigned in the admin, but are not promoted on the public site.
alter table public.universities add column if not exists active boolean not null default false;
