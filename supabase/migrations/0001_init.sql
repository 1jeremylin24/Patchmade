-- 0001_init: a tiny table the /status page reads to prove the app can reach Supabase.
-- Safe to run more than once.

create table if not exists public.health (
  id         bigint generated always as identity primary key,
  message    text        not null,
  created_at timestamptz not null default now()
);

-- One seed row for the health check to read (only added if the table is empty,
-- so running this file again doesn't add duplicates).
insert into public.health (message)
select 'ok'
where not exists (select 1 from public.health);

-- Row Level Security: with RLS on, nothing is readable unless a policy allows it.
alter table public.health enable row level security;

-- Anyone (logged out or logged in) may read. No insert/update/delete policies,
-- so writes are blocked for everyone using the public key.
drop policy if exists "Anyone can read health" on public.health; -- makes re-running safe
create policy "Anyone can read health"
  on public.health
  for select
  to anon, authenticated
  using (true);

-- Make sure the API roles have table-level read access (Supabase usually grants this by default).
grant select on public.health to anon, authenticated;
