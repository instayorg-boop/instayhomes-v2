-- Tracking links from the admin Traffic page (https://instayhomes.com/?src=<link code>).
-- 1. Count visits per link. Only the server (service role) can add to the count.
-- 2. Record on the profile which link a new account came through, as a snapshot of the
--    campaign's source and name, so removing a link later keeps the person's campaign.

alter table public.campaigns add column visits integer not null default 0;

alter table public.profiles
  add column source text,
  add column source_detail text,
  add column campaign_slug text;

create or replace function public.record_campaign_visit(p_slug text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.campaigns set visits = visits + 1 where slug = p_slug;
$$;

revoke all on function public.record_campaign_visit(text) from public, anon, authenticated;
grant execute on function public.record_campaign_visit(text) to service_role;

-- Same as before, plus the link code the browser passed at sign-up (user metadata "src").
-- An unknown or missing code leaves the three new columns empty.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_source text;
  v_name text;
  v_slug text;
begin
  select c.source, c.name, c.slug
    into v_source, v_name, v_slug
    from public.campaigns c
    where c.slug = lower(nullif(trim(new.raw_user_meta_data->>'src'), ''))
    limit 1;

  insert into public.profiles (id, name, source, source_detail, campaign_slug)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    v_source,
    v_name,
    v_slug
  );
  insert into public.user_roles (user_id, role) values (new.id, 'student');
  return new;
end $function$;
