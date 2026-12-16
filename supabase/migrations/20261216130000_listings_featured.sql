-- Featured listings: Instay picks which homes show first in search, on the larger featured card.
-- Off by default, so every home keeps the normal card until an admin turns it on.
alter table public.listings
  add column if not exists featured boolean not null default false;

comment on column public.listings.featured is
  'Shown first in search on the featured card. Set by Instay admins only.';
