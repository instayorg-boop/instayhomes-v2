-- Per-user activity: contacted homes, home reports, money-back claims, "notify me" requests.
-- Contacts: own rows under RLS. Reports, claims and notify requests are written by server
-- functions (validated, service role) so guests can still report/notify; users read their own claims.

create table public.contact_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  listing_id text not null references public.listings(id) on delete cascade,
  room_id text,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table public.home_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id text not null references public.listings(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 200),
  details text not null default '' check (char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);
create index home_reports_listing_idx on public.home_reports(listing_id);
create index home_reports_status_idx on public.home_reports(status, created_at desc);

create table public.claims (
  reference text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  listing_id text references public.listings(id) on delete set null,
  home_name text not null default '' check (char_length(home_name) <= 200),
  problem text not null check (problem in ('fake','taken','not-as-advertised')),
  outcome text not null check (outcome in ('refund','credit')),
  details text not null default '' check (char_length(details) <= 4000),
  phone text not null default '' check (char_length(phone) <= 40),
  status text not null default 'received' check (status in ('received','reviewing','refunded','credited','declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index claims_user_idx on public.claims(user_id, created_at desc);
create index claims_status_idx on public.claims(status, created_at desc);
create trigger claims_updated before update on public.claims for each row execute function public.set_updated_at();

create table public.notify_requests (
  id uuid primary key default gen_random_uuid(),
  university_id text not null references public.universities(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  contact text not null check (char_length(contact) between 3 and 200),
  created_at timestamptz not null default now(),
  unique (university_id, contact)
);

alter table public.contact_events enable row level security;
alter table public.home_reports enable row level security;
alter table public.claims enable row level security;
alter table public.notify_requests enable row level security;

create policy "own contacts" on public.contact_events for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "admin read contacts" on public.contact_events for select to authenticated
  using (private.has_role((select auth.uid()), 'admin'));

create policy "own claims read" on public.claims for select to authenticated using (user_id = (select auth.uid()));
create policy "admin read claims" on public.claims for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read reports" on public.home_reports for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admin read notify requests" on public.notify_requests for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
