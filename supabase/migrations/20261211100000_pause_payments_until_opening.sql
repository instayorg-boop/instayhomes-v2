-- Opening day, 11 Dec 2026: students can browse from the morning, but paying for access opens at
-- 17:00 Lusaka time (15:00 UTC). Both payment edge functions (payments, lipila-payments) insert
-- the payments row before they ask the mobile money provider for the money, and stop if the
-- insert fails. So refusing the insert here stops an early payment from any route, the API
-- included, without redeploying the functions. The site's own time is in src/lib/launch.ts
-- (PAYMENTS_OPEN_AT); change both together. After 17:00 the trigger lets everything through and
-- can be dropped in a later migration.
create or replace function private.pause_payments_until_opening()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if now() < timestamptz '2026-12-11 15:00:00+00' then
    raise exception 'Paying for access opens at 17:00 Lusaka time on 11 December.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists pause_payments_until_opening on public.payments;
create trigger pause_payments_until_opening
  before insert on public.payments
  for each row execute function private.pause_payments_until_opening();
