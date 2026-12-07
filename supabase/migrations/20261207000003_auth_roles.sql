-- Phase 4: profiles, roles, admin RLS, per-user saved homes.
create type public.app_role as enum ('student', 'landlord', 'admin');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  university_id text references public.universities(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
create index user_roles_user_idx on public.user_roles(user_id);

create or replace function private.has_role(_user_id uuid, _role public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function private.has_role(uuid, public.app_role) from public, anon;
grant execute on function private.has_role(uuid, public.app_role) to authenticated;

-- New sign-ups get a profile and the student role. Admin/landlord roles are granted only by the service role.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''));
  insert into public.user_roles (user_id, role) values (new.id, 'student');
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.saved_homes (
  user_id uuid not null references auth.users(id) on delete cascade,
  listing_id text not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.saved_homes enable row level security;

create policy "own profile read" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "admin read profiles" on public.profiles for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "own roles read" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));
create policy "admin read roles" on public.user_roles for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "own saved homes" on public.saved_homes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Admins can read everything the admin screens show (writes still go through guarded server functions).
create policy "admin read all listings" on public.listings for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read all listing photos" on public.listing_photos for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read all listing rooms" on public.listing_rooms for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read all room photos" on public.room_photos for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read all listing campuses" on public.listing_campuses for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read landlords" on public.landlords for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read audit log" on public.audit_log for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
