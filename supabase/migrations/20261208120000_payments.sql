-- Payments (Lenco mobile money) and the access they unlock.
-- Clients can only READ their own rows. Every write happens server-side (edge functions use the
-- service role). Access is granted only by public.confirm_payment, after Lenco confirms payment.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  plan text not null check (plan in ('self-service','assisted')),
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'ZMW' check (currency in ('ZMW','USD')),
  method text not null default 'mobile-money',
  operator text check (operator in ('mtn','airtel','zamtel')),
  phone text,
  email text not null,
  reference text not null unique,        -- ours: sent to Lenco
  provider_reference text,               -- Lenco's lencoReference
  status text not null default 'pending' check (status in ('pending','succeeded','failed')),
  failure_reason text,
  promo_code text,
  receipt_sent_at timestamptz,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index payments_user_idx on public.payments(user_id, created_at desc);
create index payments_status_idx on public.payments(status, created_at desc);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  payment_id uuid not null unique references public.payments(id) on delete restrict,
  plan text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null
);
create index subscriptions_user_idx on public.subscriptions(user_id, ends_at desc);

alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
create policy "own payments" on public.payments for select to authenticated using (user_id = (select auth.uid()));
create policy "own subscriptions" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy "admins read payments" on public.payments for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
create policy "admins read subscriptions" on public.subscriptions for select to authenticated using (private.has_role((select auth.uid()), 'admin'));
revoke insert, update, delete on public.payments, public.subscriptions from anon, authenticated;

-- Marks a payment succeeded and grants 30 days, once. Safe to call many times (webhook retries,
-- polling): returns true only for the call that granted access. Renewing early stacks on the end date.
create or replace function public.confirm_payment(p_reference text, p_provider_reference text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare p public.payments; start_at timestamptz;
begin
  select * into p from public.payments where reference = p_reference for update;
  if not found or p.status = 'succeeded' then return false; end if;
  update public.payments set status = 'succeeded', completed_at = now(), failure_reason = null,
    provider_reference = coalesce(p_provider_reference, provider_reference) where id = p.id;
  select greatest(now(), coalesce(max(ends_at), now())) into start_at from public.subscriptions where user_id = p.user_id;
  insert into public.subscriptions (user_id, payment_id, plan, starts_at, ends_at)
    values (p.user_id, p.id, p.plan, start_at, start_at + interval '30 days');
  return true;
end $$;

create or replace function public.fail_payment(p_reference text, p_reason text)
returns void language sql security definer set search_path = '' as $$
  update public.payments set status = 'failed', completed_at = now(), failure_reason = left(p_reason, 300)
  where reference = p_reference and status = 'pending';
$$;
revoke execute on function public.confirm_payment(text, text), public.fail_payment(text, text) from public, anon, authenticated;
grant execute on function public.confirm_payment(text, text), public.fail_payment(text, text) to service_role;
