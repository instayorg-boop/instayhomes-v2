-- Keep the role-check helper out of the public API schema (advisor 0029).
create schema if not exists private;
grant usage on schema private to authenticated;
alter function public.has_role(uuid, public.app_role) set schema private;
revoke execute on function private.has_role(uuid, public.app_role) from public, anon;
grant execute on function private.has_role(uuid, public.app_role) to authenticated;
