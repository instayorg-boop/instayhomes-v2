-- Money out: every business expense, shared by the whole team. Before this, expenses were kept in
-- each admin's browser only. Reads and writes go through admin server functions on the service
-- role, guarded by the "finance.expenses" permission (owners), so RLS is on with no policies.
create table public.expenses (
  id text primary key default gen_random_uuid()::text,
  spent_on date not null,
  category text not null check (category in (
    'ads', 'partner-payout', 'staff', 'transport', 'meals', 'merchandise',
    'hosting', 'office', 'fees', 'other'
  )),
  amount numeric(14, 2) not null check (amount > 0),
  currency text not null check (currency in ('ZMW', 'USD')),
  note text not null check (char_length(note) between 1 and 500),
  -- What it was for, e.g. "Landlord visits". Free text; the form suggests ones used before.
  project text check (project is null or char_length(project) between 1 and 80),
  -- Who paid. Null means the business paid; a name means a team member paid from their own pocket.
  paid_by text check (paid_by is null or char_length(paid_by) between 1 and 80),
  -- Ad spend: the traffic source and campaign it paid for.
  source text check (source is null or char_length(source) <= 40),
  campaign text check (campaign is null or char_length(campaign) <= 120),
  -- Partner payouts: the partner it was paid to.
  partner_id text check (partner_id is null or char_length(partner_id) <= 64),
  -- A downscaled receipt photo as a data URL. Never sent with the list; read one at a time.
  receipt text check (receipt is null or char_length(receipt) <= 3000000),
  has_receipt boolean generated always as (receipt is not null) stored,
  created_by text not null default '',
  created_at timestamptz not null default now(),
  updated_by text,
  updated_at timestamptz
);

create index expenses_spent_on_idx on public.expenses (spent_on desc, created_at desc);

alter table public.expenses enable row level security;

comment on table public.expenses is
  'Money out. Written and read only through admin server functions (finance.expenses).';
