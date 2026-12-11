-- Destructive admin actions require a short-lived, single-use email code.
create table public.admin_deletion_challenges (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('listing', 'landlord')),
  target_id text not null,
  code_hash text not null check (char_length(code_hash) = 64),
  attempts smallint not null default 0 check (attempts between 0 and 5),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index admin_deletion_challenges_admin_created_idx
  on public.admin_deletion_challenges (admin_user_id, created_at desc);

alter table public.admin_deletion_challenges enable row level security;
revoke all on public.admin_deletion_challenges from public, anon, authenticated;
grant all on public.admin_deletion_challenges to service_role;

-- A landlord with an associated listing cannot be deleted, including under concurrent requests.
alter table public.listings drop constraint if exists listings_landlord_id_fkey;
alter table public.listings
  add constraint listings_landlord_id_fkey
  foreign key (landlord_id) references public.landlords(id) on delete restrict;

create or replace function public.consume_admin_deletion_code(
  p_challenge_id uuid,
  p_admin_user_id uuid,
  p_target_type text,
  p_target_id text,
  p_code_hash text
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  challenge public.admin_deletion_challenges%rowtype;
begin
  select *
    into challenge
    from public.admin_deletion_challenges
   where id = p_challenge_id
     and admin_user_id = p_admin_user_id
     and target_type = p_target_type
     and target_id = p_target_id
     and consumed_at is null
     and expires_at > now()
     and attempts < 5
   for update;

  if not found then
    return false;
  end if;

  if challenge.code_hash is distinct from p_code_hash then
    update public.admin_deletion_challenges
       set attempts = attempts + 1
     where id = p_challenge_id;
    return false;
  end if;

  update public.admin_deletion_challenges
     set attempts = attempts + 1,
         consumed_at = now()
   where id = p_challenge_id;
  return true;
end;
$$;

revoke all on function public.consume_admin_deletion_code(uuid, uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.consume_admin_deletion_code(uuid, uuid, text, text, text)
  to service_role;
