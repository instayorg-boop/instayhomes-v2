create table public.launch_signups (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique
    check (char_length(phone) between 8 and 16 and phone ~ '^\+[1-9][0-9]{6,14}$'),
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index launch_signups_created_at_idx on public.launch_signups(created_at desc);

alter table public.launch_signups enable row level security;
