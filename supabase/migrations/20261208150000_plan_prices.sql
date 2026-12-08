-- What each paid plan costs, editable from the admin. Read by the payments function (which charges
-- it) and by the website (which shows it). Only the server writes, through the admin's price form.
create table public.plan_prices (
  plan text primary key check (plan in ('self-service', 'assisted')),
  amount numeric not null check (amount >= 1 and amount <= 100000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.plan_prices enable row level security;
create policy "anyone reads plan prices" on public.plan_prices for select using (true);
insert into public.plan_prices (plan, amount) values ('self-service', 199), ('assisted', 399);
