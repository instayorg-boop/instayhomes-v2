-- Core schema: universities, campuses, landlords, listings and their children, audit log.
-- Writes go through server functions using the service role until auth (phase 4) adds admin RLS.
-- Public (anon) can only read universities, campuses and live listings.

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create table public.universities (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  short text not null,
  city text not null default '',
  logo text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.campuses (
  id text primary key default gen_random_uuid()::text,
  university_id text not null references public.universities(id) on delete cascade,
  name text not null,
  city text not null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index campuses_university_idx on public.campuses(university_id);

create table public.landlords (
  id text primary key default gen_random_uuid()::text,
  first_name text not null,
  photo text not null default '',
  years int not null default 0,
  whatsapp text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.listings (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  short_title text not null default '',
  area text not null default '',
  city text not null default '',
  gender text not null default 'mixed' check (gender in ('mixed','male','female')),
  home_type text not null default 'Hostel' check (home_type in ('Hostel','Boarding house','Apartment')),
  landlord_id text references public.landlords(id) on delete set null,
  description text not null default '',
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  cover_photo_id text,
  amenities text[] not null default '{}',
  rules text[] not null default '{}',
  deposit text not null default '',
  min_stay text not null default '',
  bills text not null default '',
  video_url text,
  status text not null default 'draft' check (status in ('draft','live','hidden')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_status_idx on public.listings(status);
create index listings_landlord_idx on public.listings(landlord_id);

create table public.listing_photos (
  id text primary key default gen_random_uuid()::text,
  listing_id text not null references public.listings(id) on delete cascade,
  src text not null,
  alt text not null default '',
  position int not null default 0
);
create index listing_photos_listing_idx on public.listing_photos(listing_id, position);

create table public.listing_rooms (
  id text primary key default gen_random_uuid()::text,
  listing_id text not null references public.listings(id) on delete cascade,
  name text not null,
  short_name text not null default '',
  price int not null check (price >= 0),
  sharing int not null default 1 check (sharing >= 1),
  deposit_months boolean not null default false, -- true = one month's rent
  deposit_amount int check (deposit_amount >= 0), -- kwacha; null with deposit_months=false = not given
  size text not null default '',
  bed text not null default '',
  floor text not null default '',
  description text not null default '',
  features text[] not null default '{}',
  available_rooms int not null default 0 check (available_rooms >= 0),
  available_from date, -- null = available now
  position int not null default 0
);
create index listing_rooms_listing_idx on public.listing_rooms(listing_id, position);

create table public.room_photos (
  id text primary key default gen_random_uuid()::text,
  room_id text not null references public.listing_rooms(id) on delete cascade,
  src text not null,
  alt text not null default '',
  position int not null default 0
);
create index room_photos_room_idx on public.room_photos(room_id, position);

create table public.listing_campuses (
  listing_id text not null references public.listings(id) on delete cascade,
  campus_id text not null references public.campuses(id) on delete cascade,
  distance_km numeric(6,1) not null check (distance_km >= 0),
  manual boolean not null default false,
  primary key (listing_id, campus_id)
);
create index listing_campuses_campus_idx on public.listing_campuses(campus_id);

create table public.audit_log (
  id bigint generated always as identity primary key,
  area text not null,
  entity_id text not null,
  action text not null,
  reason text,
  actor text,
  created_at timestamptz not null default now()
);

create trigger universities_updated before update on public.universities for each row execute function public.set_updated_at();
create trigger campuses_updated before update on public.campuses for each row execute function public.set_updated_at();
create trigger landlords_updated before update on public.landlords for each row execute function public.set_updated_at();
create trigger listings_updated before update on public.listings for each row execute function public.set_updated_at();

-- RLS: on everywhere. Public read of reference data and live listings; no public writes.
alter table public.universities enable row level security;
alter table public.campuses enable row level security;
alter table public.landlords enable row level security;
alter table public.listings enable row level security;
alter table public.listing_photos enable row level security;
alter table public.listing_rooms enable row level security;
alter table public.room_photos enable row level security;
alter table public.listing_campuses enable row level security;
alter table public.audit_log enable row level security;

create policy "public read universities" on public.universities for select to anon, authenticated using (true);
create policy "public read campuses" on public.campuses for select to anon, authenticated using (true);
create policy "public read live listings" on public.listings for select to anon, authenticated using (status = 'live');
create policy "public read live listing photos" on public.listing_photos for select to anon, authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.status = 'live'));
create policy "public read live listing rooms" on public.listing_rooms for select to anon, authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.status = 'live'));
create policy "public read live room photos" on public.room_photos for select to anon, authenticated
  using (exists (select 1 from public.listing_rooms r join public.listings l on l.id = r.listing_id where r.id = room_id and l.status = 'live'));
create policy "public read live listing campuses" on public.listing_campuses for select to anon, authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.status = 'live'));
-- landlords and audit_log: no policy = service role only (landlord contact details are served by server functions).

-- Storage bucket for logos and listing photos (public read, writes via service role).
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
