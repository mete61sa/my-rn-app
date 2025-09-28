-- Users
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz default now()
);

-- Budgets
create table if not exists public.budgets (
  id text primary key,
  user_id uuid references public.users(id) on delete cascade,
  title text,
  limitTRY numeric,
  categoryId text,
  type text,
  rollover boolean,
  updated_at timestamptz
);

-- Goals
create table if not exists public.goals (
  id text primary key,
  user_id uuid references public.users(id) on delete cascade,
  title text,
  targetTRY numeric,
  months integer,
  updated_at timestamptz
);

-- Categories
create table if not exists public.categories (
  id text primary key,
  user_id uuid references public.users(id) on delete cascade,
  name text,
  emoji text,
  updated_at timestamptz
);

-- Transactions
create table if not exists public.transactions (
  id text primary key,
  user_id uuid references public.users(id) on delete cascade,
  date date,
  type text,
  category text,
  description text,
  amountTRY numeric,
  updated_at timestamptz
);

-- Settings
create table if not exists public.settings (
  user_id uuid primary key references public.users(id) on delete cascade,
  currency text,
  themeMode text,
  updated_at timestamptz
);


