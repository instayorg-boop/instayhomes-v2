-- When a home was featured, so the one featured longest stays on top in search.
-- Homes already featured count from now.
alter table public.listings
  add column if not exists featured_at timestamptz;

update public.listings set featured_at = now() where featured and featured_at is null;

comment on column public.listings.featured_at is
  'When the listing was featured. Earliest shows first in search. Null when not featured.';
