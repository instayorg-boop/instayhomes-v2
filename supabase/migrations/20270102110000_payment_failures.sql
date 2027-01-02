-- Every payment attempt that fails without (or before) a usable payments row, with its reason.
-- Written only by the lipila-payments edge function (service role); read by admin Money in.
-- Kept out of public.payments on purpose: the WhatsApp follow-up jobs read failed payments rows,
-- and these attempts should not start messages by themselves.
create table if not exists public.payment_failures (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- The signed-in student, when their sign-in was valid.
  user_id uuid references auth.users(id) on delete set null,
  -- Who an expired or invalid sign-in claimed to be. Not verified: never use it for access.
  claimed_user_id uuid,
  email text,
  plan text,
  method text,
  -- The number as the student typed it (they may have mistyped it).
  phone_entered text,
  amount numeric,
  promo_code text,
  -- Set when a payments row exists for this attempt (e.g. the provider call broke after it).
  reference text,
  -- Where it failed: auth, request, validation, promo, database, provider, unexpected.
  stage text not null,
  reason text not null,
  http_status integer,
  constraint payment_failures_reason_len check (char_length(reason) <= 500),
  constraint payment_failures_phone_len check (phone_entered is null or char_length(phone_entered) <= 32)
);

create index if not exists payment_failures_created_at_idx on public.payment_failures (created_at desc);
create index if not exists payment_failures_user_idx on public.payment_failures (user_id, created_at desc);

alter table public.payment_failures enable row level security;
-- No policies: only the service role (edge functions, admin server functions) can read or write.
revoke all on public.payment_failures from anon, authenticated;
