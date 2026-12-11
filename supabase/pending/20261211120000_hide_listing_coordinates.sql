-- NOT APPLIED. Waiting for approval: move this file into supabase/migrations/ and apply it to
-- the production project only once the owner says yes.
--
-- Keep listings' exact map position (lat, lng) out of the public API.
--
-- The browser reads live listings with the publishable key, so before this anyone could ask the
-- API for lat/lng. After it, anon and signed-in users can read every listing column except those
-- two; the site gets a rounded position (about 1 km) from a server function that uses the service
-- role, and admin pages already read and write listings through the service role.
--
-- NOTE: column grants are explicit. A column added to listings later must be added to the grant
-- below, or the public pages can't read it.
revoke select on public.listings from anon, authenticated;
grant select (
  id, title, short_title, area, city, gender, home_type, landlord_id, description,
  cover_photo_id, amenities, rules, deposit, min_stay, bills, video_url, status, published_at,
  created_at, updated_at, landlord_verified
) on public.listings to anon, authenticated;
