-- Phase 3: admin data. Writes go through admin-guarded server functions (service role);
-- admins can read under RLS, blog posts that are published are public.

-- Landlords: verification and active state
alter table public.landlords
  add column email text not null default '',
  add column verification text not null default 'unverified' check (verification in ('unverified','pending','verified')),
  add column check_id boolean not null default false,
  add column check_ownership boolean not null default false,
  add column check_visited boolean not null default false,
  add column verified_at timestamptz,
  add column verified_by text,
  add column active boolean not null default true,
  add column deactivated_at timestamptz,
  add column deactivated_reason text;

create table public.landlord_notes (
  id uuid primary key default gen_random_uuid(),
  landlord_id text not null references public.landlords(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  by_name text not null default '',
  by_id uuid,
  created_at timestamptz not null default now()
);
create index landlord_notes_landlord_idx on public.landlord_notes(landlord_id, created_at desc);

-- Team
create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  role text not null check (role in ('owner','manager','editor','support')),
  status text not null default 'invited' check (status in ('active','invited','deactivated')),
  invited_at timestamptz not null default now(),
  invited_by uuid references public.team_members(id) on delete set null,
  last_active_at timestamptz
);
create unique index team_members_email_idx on public.team_members (lower(email));

-- An invited person becomes an active team member (and gets the admin role) when they confirm
-- the invited email. Only a CONFIRMED email counts, so nobody can claim an invite by typing it.
create or replace function public.link_team_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m public.team_members;
begin
  if new.email_confirmed_at is null or new.email is null then return new; end if;
  select * into m from public.team_members
    where lower(email) = lower(new.email) and status in ('invited','active') and (user_id is null or user_id = new.id)
    limit 1;
  if found then
    update public.team_members set user_id = new.id, status = 'active' where id = m.id;
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict (user_id, role) do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.link_team_invite() from public, anon, authenticated;
create trigger on_auth_user_confirmed after insert or update of email_confirmed_at on auth.users
  for each row execute function public.link_team_invite();

-- Deactivating a member removes the admin role (done by the server function; this keeps it honest).
create or replace function public.sync_team_admin_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is not null and new.status = 'deactivated' and old.status is distinct from 'deactivated' then
    delete from public.user_roles where user_id = new.user_id and role = 'admin';
  elsif new.user_id is not null and new.status = 'active' and old.status = 'deactivated' then
    insert into public.user_roles (user_id, role) values (new.user_id, 'admin') on conflict (user_id, role) do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.sync_team_admin_role() from public, anon, authenticated;
create trigger team_members_role_sync after update of status on public.team_members
  for each row execute function public.sync_team_admin_role();

-- Audit log: who did it
alter table public.audit_log add column by_name text not null default '', add column by_id uuid;

-- Reports and claims: handling
alter table public.home_reports drop constraint home_reports_status_check;
alter table public.home_reports add constraint home_reports_status_check
  check (status in ('open','investigating','reviewing','resolved','dismissed'));
alter table public.home_reports
  add column assigned_to uuid references public.team_members(id) on delete set null,
  add column outcome text,
  add column closing_note text,
  add column closed_by text,
  add column closed_at timestamptz;
alter table public.claims
  add column assigned_to uuid references public.team_members(id) on delete set null,
  add column closing_note text,
  add column closed_by text,
  add column closed_at timestamptz;

create table public.report_notes (
  id uuid primary key default gen_random_uuid(),
  home_report_id uuid references public.home_reports(id) on delete cascade,
  claim_reference text references public.claims(reference) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  by_name text not null default '',
  by_id uuid,
  created_at timestamptz not null default now(),
  check ((home_report_id is not null) <> (claim_reference is not null))
);

-- Partners, promo codes, campaigns
create table public.partners (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  contact_name text not null default '',
  phone text not null default '',
  email text not null default '',
  rule jsonb not null default '{"kind":"none"}',
  notes text not null default '',
  created_at timestamptz not null default now()
);
create table public.promo_codes (
  code text primary key check (code = upper(code)),
  type text not null check (type in ('percent','fixed')),
  value numeric not null check (value > 0),
  plans text[] not null default '{}',
  usage_limit int check (usage_limit is null or usage_limit > 0),
  starts date not null,
  ends date not null,
  partner_id text references public.partners(id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index promo_codes_partner_idx on public.promo_codes(partner_id);
create table public.campaigns (
  id text primary key default gen_random_uuid()::text,
  source text not null,
  name text not null,
  slug text not null unique,
  created_by text not null default '',
  created_at timestamptz not null default now()
);

-- Blog
create table public.blog_posts (
  slug text primary key,
  title text not null,
  dek text not null default '',
  category text not null,
  image text,
  image_alt text not null default '',
  body text not null default '',
  status text not null default 'draft' check (status in ('draft','published')),
  published_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger blog_posts_updated before update on public.blog_posts for each row execute function public.set_updated_at();

alter table public.landlord_notes enable row level security;
alter table public.team_members enable row level security;
alter table public.report_notes enable row level security;
alter table public.partners enable row level security;
alter table public.promo_codes enable row level security;
alter table public.campaigns enable row level security;
alter table public.blog_posts enable row level security;

create policy "admin read landlord notes" on public.landlord_notes for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read team" on public.team_members for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read report notes" on public.report_notes for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read partners" on public.partners for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read promo codes" on public.promo_codes for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read campaigns" on public.campaigns for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "public read published posts" on public.blog_posts for select to anon, authenticated using (status = 'published');
create policy "admin read all posts" on public.blog_posts for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
