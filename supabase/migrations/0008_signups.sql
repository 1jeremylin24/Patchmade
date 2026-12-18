-- 0008_signups: a sign-up page for each workspace. People ask to join; a person approves them.
-- Run after 0007. Safe to run more than once.
--
-- Why approval: Patchmade can't email anyone to check that an address really belongs to the person who typed it,
-- so a sign-up never becomes a contact by itself. It waits in a short queue until someone on the team says yes.

-- The page's address holds a random token. Null means the page is off.
alter table public.organizations add column if not exists signup_token uuid;
create unique index if not exists organizations_signup_token_idx
  on public.organizations (signup_token) where signup_token is not null;

create table if not exists public.signup_requests (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations (id) on delete cascade,
  email      text not null check (
    email = lower(email) and char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'
  ),
  first_name text not null default '' check (char_length(first_name) <= 100),
  last_name  text not null default '' check (char_length(last_name) <= 100),
  created_at timestamptz not null default now(),
  unique (org_id, email)
);
create index if not exists signup_requests_org_idx on public.signup_requests (org_id, created_at);

alter table public.signup_requests enable row level security;
revoke all on public.signup_requests from anon, authenticated;
grant select on public.signup_requests to authenticated;
drop policy if exists "Members read sign-up requests" on public.signup_requests;
create policy "Members read sign-up requests" on public.signup_requests
  for select to authenticated using (private.is_member(org_id));

-- ---- What a visitor can do (these two are the only functions here that someone not signed in may call) ----

-- The name to show on the page. Reveals nothing but the workspace's own name, and only for a live token.
create or replace function public.signup_page_details(p_token uuid)
returns table (org_name text)
language sql stable security definer set search_path = '' as $$
  select o.name from public.organizations o
  where o.signup_token = p_token and (o.expires_at is null or o.expires_at > now());
$$;

-- Returns 'ok', 'invalid' (not an email address), 'demo_address' (a practice workspace takes only example.com,
-- .org and .net), 'full' (50 people are already waiting) or 'closed' (no such page).
-- Someone already on the list, already waiting or blocked gets the same 'ok' as a new person, so this form
-- can't be used to find out who is on somebody's list.
create or replace function public.request_signup(p_token uuid, p_email text, p_first text, p_last text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
  v_demo boolean;
  v_email text := lower(btrim(coalesce(p_email, '')));
begin
  select o.id, o.is_demo into v_org, v_demo from public.organizations o
    where o.signup_token = p_token and (o.expires_at is null or o.expires_at > now());
  if v_org is null then return 'closed'; end if;
  if char_length(v_email) > 254 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then return 'invalid'; end if;
  if v_demo and v_email !~ '@([a-z0-9-]+\.)*example\.(com|org|net)$' then return 'demo_address'; end if;
  if exists (select 1 from public.contacts c where c.org_id = v_org and c.email = v_email)
     or exists (select 1 from public.suppressions s where s.org_id = v_org and s.email = v_email)
     or exists (select 1 from public.signup_requests r where r.org_id = v_org and r.email = v_email) then
    return 'ok';
  end if;
  if (select count(*) from public.signup_requests r where r.org_id = v_org) >= 50 then return 'full'; end if;
  insert into public.signup_requests (org_id, email, first_name, last_name)
    values (v_org, v_email, left(btrim(coalesce(p_first, '')), 100), left(btrim(coalesce(p_last, '')), 100))
    on conflict do nothing;
  return 'ok';
end $$;

-- ---- What someone on the team can do ----

-- Row Level Security limits this to the caller's own workspace.
create or replace function public.list_signup_requests(p_org uuid)
returns table (id uuid, email text, first_name text, last_name text, created_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select r.id, r.email, r.first_name, r.last_name, r.created_at
  from public.signup_requests r where r.org_id = p_org
  order by r.created_at, r.id
  limit 100;
$$;

-- The page's token, or null when it is off. Only members of the workspace can read it.
create or replace function public.get_signup_page(p_org uuid) returns uuid
language sql stable security invoker set search_path = '' as $$
  select o.signup_token from public.organizations o where o.id = p_org;
$$;

-- Turns the page on or off. A new link replaces the old one, which then stops working.
create or replace function public.set_signup_page(p_org uuid, p_on boolean, p_new_link boolean default false)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_token uuid;
begin
  if not private.can_edit(p_org) then raise exception 'You cannot change this workspace'; end if;
  update public.organizations o set signup_token = case
      when not p_on then null
      when p_new_link or o.signup_token is null then gen_random_uuid()
      else o.signup_token end
    where o.id = p_org returning o.signup_token into v_token;
  return v_token;
end $$;

-- 'approved', 'declined', 'blocked' (the address is on the do-not-email list, so nothing was added) or 'missing'.
-- Approving adds the person as a contact whose consent source is the sign-up form, in a list called Sign-ups.
create or replace function public.decide_signup(p_org uuid, p_request uuid, p_approve boolean)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_req public.signup_requests;
  v_contact uuid;
  v_list uuid;
begin
  if not private.can_edit(p_org) then return 'missing'; end if;
  delete from public.signup_requests r where r.id = p_request and r.org_id = p_org returning * into v_req;
  if v_req.id is null then return 'missing'; end if;
  if not p_approve then return 'declined'; end if;
  if exists (select 1 from public.suppressions s where s.org_id = p_org and s.email = v_req.email) then
    return 'blocked';
  end if;
  insert into public.contacts (org_id, email, first_name, last_name, consent_source, consent_note)
    values (p_org, v_req.email, v_req.first_name, v_req.last_name, 'signup_form', 'Asked to join on your sign-up page')
    on conflict (org_id, email) do nothing;
  select c.id into v_contact from public.contacts c where c.org_id = p_org and c.email = v_req.email;
  insert into public.lists (org_id, name) values (p_org, 'Sign-ups') on conflict do nothing;
  select l.id into v_list from public.lists l where l.org_id = p_org and lower(l.name) = 'sign-ups';
  insert into public.list_contacts (org_id, list_id, contact_id) values (p_org, v_list, v_contact)
    on conflict do nothing;
  return 'approved';
end $$;

revoke all on function
  public.signup_page_details(uuid), public.request_signup(uuid, text, text, text),
  public.list_signup_requests(uuid), public.get_signup_page(uuid),
  public.set_signup_page(uuid, boolean, boolean), public.decide_signup(uuid, uuid, boolean)
from public, anon;
grant execute on function public.signup_page_details(uuid), public.request_signup(uuid, text, text, text)
  to anon, authenticated;
grant execute on function
  public.list_signup_requests(uuid), public.get_signup_page(uuid),
  public.set_signup_page(uuid, boolean, boolean), public.decide_signup(uuid, uuid, boolean)
to authenticated;
