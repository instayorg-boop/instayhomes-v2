-- Atomic "find or create" for a mobile-money payment attempt. The edge function used to look for a
-- recent pending payment and then insert, which let two near-simultaneous requests both pass the
-- check and prompt the phone twice. A per-user/plan advisory lock makes check + insert one step.
create or replace function public.claim_mobile_payment(
  p_user_id uuid,
  p_plan text,
  p_amount numeric,
  p_currency text,
  p_promo text,
  p_operator text,
  p_phone text,
  p_email text,
  p_reference text
) returns table (payment_id uuid, created boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  found_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_plan, 0));

  select id into found_id
  from payments
  where user_id = p_user_id
    and status = 'pending'
    and plan = p_plan
    and amount = p_amount
    and phone = p_phone
    and reference like 'LP-%'
    and created_at >= now() - interval '3 minutes'
  order by created_at desc
  limit 1;

  if found_id is not null then
    return query select found_id, false;
    return;
  end if;

  insert into payments (user_id, plan, amount, currency, promo_code, method, operator, phone, email, reference)
  values (p_user_id, p_plan, p_amount, p_currency, p_promo, 'mobile-money', p_operator, p_phone, p_email, p_reference)
  returning id into found_id;

  return query select found_id, true;
end;
$$;

revoke all on function public.claim_mobile_payment(uuid, text, numeric, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.claim_mobile_payment(uuid, text, numeric, text, text, text, text, text, text) to service_role;
