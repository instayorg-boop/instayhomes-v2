-- Defense in depth: anon/authenticated should only be able to write where a write policy exists.
revoke insert, update, delete, truncate, references, trigger on all tables in schema public from anon, authenticated;
grant insert, update, delete on public.saved_homes, public.contact_events to authenticated;
grant update on public.profiles to authenticated;
alter default privileges for role postgres in schema public revoke insert, update, delete, truncate on tables from anon, authenticated;

-- Media bucket: images only, 8 MB max (SVG excluded: it can carry script).
update storage.buckets
   set file_size_limit = 8388608,
       allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif']
 where id = 'media';
