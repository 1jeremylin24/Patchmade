-- 0002_workspaces: companies ("organizations"), who belongs to them, and temporary demo workspaces.
-- Safe to run more than once. Paste the whole file into the Supabase SQL Editor and click Run.

-- Helpers live in a schema the public API does not expose.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table if not exists public.organizations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 100),
  is_demo    boolean not null default true,
  -- US law requires a real postal address in every marketing email, so templates put this in the footer.
  postal_address text not null default '' check (char_length(postal_address) <= 300),
  expires_at timestamptz, -- set for guest workspaces; null means it stays
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  org_id     uuid not null references public.organizations (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       text not null check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index if not exists memberships_user_id_idx on public.memberships (user_id);

-- "security definer" lets these read memberships without triggering the table's own rules in a loop.
-- The empty search_path stops anyone from swapping in a fake table with the same name.
create or replace function private.is_member(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m join public.organizations o on o.id = m.org_id
    where m.org_id = p_org and m.user_id = (select auth.uid())
      and (o.expires_at is null or o.expires_at > now())
  );
$$;

create or replace function private.can_edit(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m join public.organizations o on o.id = m.org_id
    where m.org_id = p_org and m.user_id = (select auth.uid()) and m.role in ('owner', 'editor')
      and (o.expires_at is null or o.expires_at > now())
  );
$$;

revoke all on function private.is_member(uuid), private.can_edit(uuid) from public;
grant execute on function private.is_member(uuid), private.can_edit(uuid) to authenticated;

alter table public.organizations enable row level security;
alter table public.memberships enable row level security;

-- Supabase may grant everything by default, so start from nothing.
-- People can read their own data; changes go through functions.
revoke all on public.organizations, public.memberships from anon, authenticated;
grant select on public.organizations, public.memberships to authenticated;

drop policy if exists "Members read their organization" on public.organizations;
create policy "Members read their organization" on public.organizations
  for select to authenticated using (private.is_member(id));

drop policy if exists "Members read memberships" on public.memberships;
create policy "Members read memberships" on public.memberships
  for select to authenticated using (private.is_member(org_id));

-- The signed-in person's workspace (the oldest one, until there is a way to switch).
create or replace function public.my_workspace()
returns table (id uuid, name text, postal_address text, is_demo boolean, expires_at timestamptz, role text)
language sql stable security invoker set search_path = '' as $$
  select o.id, o.name, o.postal_address, o.is_demo, o.expires_at, m.role
  from public.memberships m join public.organizations o on o.id = m.org_id
  where m.user_id = (select auth.uid())
  order by o.created_at, o.id
  limit 1;
$$;
revoke all on function public.my_workspace() from public, anon;
grant execute on function public.my_workspace() to authenticated;

-- Removes guest workspaces and guest logins after 24 hours. Deleting them deletes everything inside.
create or replace function private.delete_expired_demos() returns void
language sql security definer set search_path = '' as $$
  delete from public.organizations where expires_at < now();
  delete from auth.users where is_anonymous and created_at < now() - interval '24 hours';
$$;
revoke all on function private.delete_expired_demos() from public;

-- Run the cleanup every hour where the scheduler exists (Supabase has it; our tests do not).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('delete-expired-demos', '17 * * * *', 'select private.delete_expired_demos()');
  end if;
end $$;
