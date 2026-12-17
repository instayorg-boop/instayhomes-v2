-- Save the WhatsApp number typed at signup to profiles.phone.
-- The signup form sends it as raw_user_meta_data.phone in E.164 ("+260971234567").
-- Only a well-formed number is kept (Zambian +260 7/9 numbers, or another country's +code);
-- anything else is left as '' so the student can still add it later from their profile.
-- Undo: re-run the handle_new_user body from 20261211090000_campaign_tracking.sql.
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
  v_phone text := regexp_replace(coalesce(new.raw_user_meta_data->>'phone', ''), '[^0-9+]', '', 'g');
begin
  if v_phone !~ '^\+[1-9][0-9]{6,14}$'
     or (v_phone like '+260%' and v_phone !~ '^\+260[79][0-9]{8}$') then
    v_phone := '';
  end if;

  select c.source, c.name, c.slug
    into v_source, v_name, v_slug
    from public.campaigns c
    where c.slug = lower(nullif(trim(new.raw_user_meta_data->>'src'), ''))
    limit 1;

  insert into public.profiles (id, name, phone, source, source_detail, campaign_slug)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    v_phone,
    v_source,
    v_name,
    v_slug
  );
  insert into public.user_roles (user_id, role) values (new.id, 'student');
  return new;
end $function$;
