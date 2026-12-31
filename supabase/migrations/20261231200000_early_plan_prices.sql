-- Early prices: a plan can sell below its regular price until a set time. While early_ends_at is in
-- the future, `amount` is the early price that is shown and charged, and `regular_amount` is the
-- price shown crossed out beside it. When early_ends_at passes, the website shows the regular price
-- on its own, and end_early_plan_prices() (run by pg_cron) makes it the charged `amount`, so the
-- payments functions, which only read `amount`, charge it without being redeployed.
alter table public.plan_prices
  add column regular_amount numeric
    check (regular_amount is null or (regular_amount >= 1 and regular_amount <= 100000)),
  add column early_ends_at timestamptz,
  add constraint plan_prices_early_pair check ((regular_amount is null) = (early_ends_at is null)),
  add constraint plan_prices_early_below_regular check (regular_amount is null or regular_amount > amount);

-- Moves every plan whose early price has ended onto its regular price. Safe to run any number of
-- times: it only touches rows whose end time has passed.
create or replace function public.end_early_plan_prices()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  moved integer;
begin
  update public.plan_prices
     set amount = regular_amount,
         regular_amount = null,
         early_ends_at = null,
         updated_at = now(),
         updated_by = null
   where early_ends_at is not null
     and early_ends_at <= now();
  get diagnostics moved = row_count;
  return moved;
end;
$$;
revoke all on function public.end_early_plan_prices() from public, anon, authenticated;

-- Housing season 2027: Self-service K199 and Assisted K399 are early prices until the end of
-- Sunday 3 January (Lusaka, UTC+2). From Monday 4 January they are K249 and K449.
update public.plan_prices
   set regular_amount = case plan when 'self-service' then 249 when 'assisted' then 449 end,
       early_ends_at = '2027-01-04 00:00:00+02',
       updated_at = now()
 where plan in ('self-service', 'assisted');

-- 22:00 UTC on 3 January is midnight in Lusaka. It runs each minute up to 22:05 in case one run is
-- missed; every run after the first changes nothing. Remove it once the switch has happened.
select cron.schedule(
  'end-early-plan-prices-2027-01-03',
  '0-5 22 3 1 *',
  $$select public.end_early_plan_prices()$$
);

-- The WhatsApp bot reads plan prices through this function. It now also gets the regular price and
-- the early price's last day while one runs, with a short note it can pass on. The price it quotes
-- switches at the end time even before the job above has run.
drop function if exists public.bot_plan_prices();
create function public.bot_plan_prices()
returns table (
  plan text,
  price_zmw numeric,
  updated date,
  regular_price_zmw numeric,
  early_price_last_day date,
  price_note text
)
language sql
stable
security definer
set search_path to ''
as $$
  select p.plan,
         case when p.early_ends_at is not null and p.early_ends_at <= now()
              then p.regular_amount else p.amount end,
         (p.updated_at at time zone 'Africa/Lusaka')::date,
         case when p.early_ends_at > now() then p.regular_amount end,
         case when p.early_ends_at > now()
              then ((p.early_ends_at - interval '1 second') at time zone 'Africa/Lusaka')::date end,
         case when p.early_ends_at > now() then
           'Early price until ' ||
           trim(to_char((p.early_ends_at - interval '1 second') at time zone 'Africa/Lusaka', 'FMDay FMDD FMMonth')) ||
           '. From ' ||
           trim(to_char(p.early_ends_at at time zone 'Africa/Lusaka', 'FMDay FMDD FMMonth')) ||
           ' it is K' || p.regular_amount::text ||
           '. Mention this once in a chat, when you first give the price.'
         end
    from public.plan_prices p
   where p.plan in ('self-service', 'assisted')
   order by p.amount
$$;
grant execute on function public.bot_plan_prices() to anon, authenticated, service_role;
