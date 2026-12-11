-- One row per SMS attempt from the send-launch-sms Edge Function (launch sign-ups and admin test
-- messages). Ported from the property management app's sms_send_log, without the property link.
--
-- People on the launch list agreed to ONE message when browsing opens, so a number can only ever
-- hold one 'launch' row in 'sending' or 'sent'. The function writes the 'sending' row before it
-- calls Africa's Talking, so a double click or two admins sending at once cannot text a number
-- twice. A 'failed' row does not block a retry. A 'dev' row (SMS_DEV_MODE, nothing went out) does
-- not block the real send later.
create table public.sms_send_log (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('launch', 'test')),
  recipient_phone text not null,
  message text not null,
  status text not null check (status in ('sending', 'sent', 'dev', 'failed')),
  provider_detail text,
  sent_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index sms_send_log_one_launch_per_phone
  on public.sms_send_log (recipient_phone)
  where kind = 'launch' and status in ('sending', 'sent');

create index sms_send_log_created_at_idx on public.sms_send_log (created_at desc);

create trigger sms_send_log_updated before update on public.sms_send_log
  for each row execute function public.set_updated_at();

-- No policies: only the service role (the Edge Function) reads or writes this table.
alter table public.sms_send_log enable row level security;

-- The tracking link the launch SMS uses (https://instayhomes.com/?src=sms), so visits and sign-ups
-- from it show on the admin Traffic page under the SMS source.
insert into public.campaigns (source, name, slug, created_by)
values ('sms', 'Launch SMS', 'sms', 'migration')
on conflict (slug) do nothing;
