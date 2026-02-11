-- Supabase migration: budget submissions table for portfolio form
-- Goal: store budget/contact leads and support simple rate limiting.

create extension if not exists "pgcrypto";

create table if not exists public.budget_submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),

  name text not null check (char_length(name) between 1 and 120),
  -- NOTE: avoid \\s here; it breaks and can reject valid emails like "test@example.com"
  email text not null check (email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  message text not null check (char_length(message) between 1 and 2000),

  -- keep as text to match current frontend values
  budget text not null check (budget in ('1k-3k', '3k-6k', '6k-10k', 'more')),

  -- optional metadata (avoid storing raw IP/UA; store hashes only)
  ip_hash text,
  ua_hash text,
  turnstile_action text
);

create index if not exists budget_submissions_created_at_idx
  on public.budget_submissions (created_at desc);

create index if not exists budget_submissions_ip_hash_created_at_idx
  on public.budget_submissions (ip_hash, created_at desc);

alter table public.budget_submissions enable row level security;

-- Default-deny: no policies added here. Edge Functions using service role can still insert.
revoke all on table public.budget_submissions from anon, authenticated;
grant usage on schema public to anon, authenticated;
