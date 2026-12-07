-- Public pages need to know whether a listing's landlord is verified, but the landlords table is
-- service-role only (phone numbers). Keep a denormalized flag on listings, maintained by triggers.
alter table public.listings add column landlord_verified boolean not null default false;

update public.listings l set landlord_verified = (ld.verification = 'verified' and ld.active)
  from public.landlords ld where ld.id = l.landlord_id;

create or replace function public.sync_listing_landlord_verified() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'landlords' then
    update public.listings set landlord_verified = (new.verification = 'verified' and new.active)
      where landlord_id = new.id;
  else
    new.landlord_verified := coalesce(
      (select verification = 'verified' and active from public.landlords where id = new.landlord_id), false);
  end if;
  return new;
end $$;
revoke execute on function public.sync_listing_landlord_verified() from public, anon, authenticated;

create trigger landlords_sync_verified after update of verification, active on public.landlords
  for each row execute function public.sync_listing_landlord_verified();
create trigger listings_sync_verified before insert or update of landlord_id on public.listings
  for each row execute function public.sync_listing_landlord_verified();
