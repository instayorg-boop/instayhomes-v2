-- Paying for access opened early on 11 Dec 2026 (about 11:45 Lusaka time), at the owner's request.
-- Removes the opening-day lock added in 20261211100000_pause_payments_until_opening.sql.
drop trigger if exists pause_payments_until_opening on public.payments;
drop function if exists private.pause_payments_until_opening();
