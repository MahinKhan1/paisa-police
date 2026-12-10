create extension if not exists "pgcrypto";
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  created_at timestamptz default now()
);
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  balance numeric not null default 0,
  created_at timestamptz default now()
);
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  type text not null check (type in ('income','expense','transfer','loan')),
  category text not null default 'Others',
  account text not null,
  to_account text,
  note text default '',
  amount numeric not null check (amount > 0),
  person text,
  loan_kind text check (loan_kind in ('lent','borrowed','returned','lent_returned','borrowed_repaid')),
  loan_id text,
  created_at timestamptz default now()
);
create table if not exists public.fixed_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  amount numeric not null check (amount > 0),
  due_day integer,
  total_bill numeric,
  people integer,
  created_at timestamptz default now()
);
create table if not exists public.fixed_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  fixed_id uuid,
  month text not null,
  date date not null,
  account text not null,
  amount numeric not null,
  created_at timestamptz default now()
);
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month text not null,
  amount numeric not null,
  unique(user_id, month)
);
create table if not exists public.loans (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  person text not null,
  kind text not null check (kind in ('lent','borrowed')),
  amount numeric not null,
  account text not null default 'Cash',
  date date not null,
  due_date date,
  note text default '',
  repaid numeric not null default 0,
  repayments jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);
alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.fixed_expenses enable row level security;
alter table public.fixed_payments enable row level security;
alter table public.budgets enable row level security;
alter table public.loans enable row level security;
create policy "own profile" on public.profiles for all using (auth.uid() = id);
create policy "own accounts" on public.accounts for all using (auth.uid() = user_id);
create policy "own transactions" on public.transactions for all using (auth.uid() = user_id);
create policy "own fixed" on public.fixed_expenses for all using (auth.uid() = user_id);
create policy "own fixed payments" on public.fixed_payments for all using (auth.uid() = user_id);
create policy "own budgets" on public.budgets for all using (auth.uid() = user_id);
create policy "own loans" on public.loans for all using (auth.uid() = user_id);
