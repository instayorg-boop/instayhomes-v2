-- ZICTA added 055 (Zamtel), 056 (MTN) and 057 (Airtel). Functions that only knew 07x and 09x
-- dropped these numbers: the signup trigger saved them blank and the follow-up lists skipped them.
-- Rewrites just that pattern in each function that has it, and leaves everything else as it is.
do $$
declare fn oid;
begin
  for fn in
    select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('handle_new_user', 'bot_failed_payments', 'bot_unpaid_signups')
  loop
    execute replace(pg_get_functiondef(fn), '[79][0-9]{8}', '[579][0-9]{8}');
  end loop;
end $$;
