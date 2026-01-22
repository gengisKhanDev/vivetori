create extension if not exists pgcrypto;

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  description text not null,
  category text,
  sentiment text,
  processed boolean not null default false,

  constraint tickets_category_check
    check (category is null or category in ('TECHNICAL','BILLING','SALES','OTHER')),
  constraint tickets_sentiment_check
    check (sentiment is null or sentiment in ('POSITIVE','NEUTRAL','NEGATIVE')),
  constraint tickets_processed_consistency
    check (processed = false or (category is not null and sentiment is not null))
);

alter table public.tickets enable row level security;

drop policy if exists "tickets_read_public" on public.tickets;

create policy "tickets_read_public"
on public.tickets
for select
to anon, authenticated
using (true);
