-- 0003_contacts: contacts, lists, the permanent do-not-email list, and the import.
-- Run after 0002. Safe to run more than once.

create table if not exists public.lists (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 100),
  created_at timestamptz not null default now(),
  unique (org_id, id)
);
create unique index if not exists lists_org_name_idx on public.lists (org_id, lower(name));

create table if not exists public.contacts (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations (id) on delete cascade,
  email          text not null check (
    email = lower(email) and char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'
  ),
  first_name     text not null default '' check (char_length(first_name) <= 100),
  last_name      text not null default '' check (char_length(last_name) <= 100),
  -- How this person agreed to get email. Answers "why did I get this?"
  consent_source text not null check (consent_source in ('signup_form', 'in_person', 'customer', 'member', 'other')),
  consent_note   text not null default '' check (char_length(consent_note) <= 300),
  created_at     timestamptz not null default now(),
  unique (org_id, email),
  unique (org_id, id)
);

-- org_id is part of both links, so a contact can never be put in another company's list.
create table if not exists public.list_contacts (
  org_id     uuid not null,
  list_id    uuid not null,
  contact_id uuid not null,
  primary key (list_id, contact_id),
  foreign key (org_id, list_id) references public.lists (org_id, id) on delete cascade,
  foreign key (org_id, contact_id) references public.contacts (org_id, id) on delete cascade
);
create index if not exists list_contacts_contact_idx on public.list_contacts (org_id, contact_id);

-- Keyed by address, not by contact: deleting and re-importing someone must not unblock them.
create table if not exists public.suppressions (
  org_id     uuid not null references public.organizations (id) on delete cascade,
  email      text not null check (email = lower(email)),
  reason     text not null check (reason in ('unsubscribed', 'bounced', 'complained', 'manual')),
  created_at timestamptz not null default now(),
  primary key (org_id, email)
);

-- Last line of defence for the public demo: real addresses cannot be stored, whatever the app does.
create or replace function private.demo_addresses_only() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email !~ '@([a-z0-9-]+\.)*example\.(com|org|net)$'
     and exists (select 1 from public.organizations o where o.id = new.org_id and o.is_demo) then
    raise exception 'Demo workspaces only accept example.com, example.org and example.net addresses';
  end if;
  return new;
end $$;
revoke all on function private.demo_addresses_only() from public;

drop trigger if exists demo_addresses_only on public.contacts;
create trigger demo_addresses_only before insert or update on public.contacts
  for each row execute function private.demo_addresses_only();
drop trigger if exists demo_addresses_only on public.suppressions;
create trigger demo_addresses_only before insert or update on public.suppressions
  for each row execute function private.demo_addresses_only();

alter table public.lists enable row level security;
alter table public.contacts enable row level security;
alter table public.list_contacts enable row level security;
alter table public.suppressions enable row level security;

revoke all on public.lists, public.contacts, public.list_contacts, public.suppressions from anon, authenticated;
grant select on public.lists, public.contacts, public.list_contacts, public.suppressions to authenticated;
grant delete on public.contacts to authenticated;

drop policy if exists "Members read lists" on public.lists;
create policy "Members read lists" on public.lists
  for select to authenticated using (private.is_member(org_id));
drop policy if exists "Members read contacts" on public.contacts;
create policy "Members read contacts" on public.contacts
  for select to authenticated using (private.is_member(org_id));
drop policy if exists "Editors delete contacts" on public.contacts;
create policy "Editors delete contacts" on public.contacts
  for delete to authenticated using (private.can_edit(org_id));
drop policy if exists "Members read list contacts" on public.list_contacts;
create policy "Members read list contacts" on public.list_contacts
  for select to authenticated using (private.is_member(org_id));
drop policy if exists "Members read suppressions" on public.suppressions;
create policy "Members read suppressions" on public.suppressions
  for select to authenticated using (private.is_member(org_id));

-- Which of these addresses are blocked or already saved? Used by the review step before an import.
create or replace function public.check_import(p_org uuid, p_emails text[])
returns table (email text, status text)
language sql stable security invoker set search_path = '' as $$
  select s.email, 'blocked' from public.suppressions s
  where s.org_id = p_org and s.email = any (p_emails)
  union all
  select c.email, 'existing' from public.contacts c
  where c.org_id = p_org and c.email = any (p_emails)
    and not exists (select 1 from public.suppressions s where s.org_id = c.org_id and s.email = c.email);
$$;

-- Adds contacts to a list in one step: either all of it is saved or none of it.
create or replace function public.import_contacts(
  p_org uuid, p_list_name text, p_consent_source text, p_consent_note text, p_rows jsonb
) returns table (saved_list uuid, added int, already_saved int, blocked int)
language plpgsql security definer set search_path = '' as $$
declare
  v_list uuid;
  v_name text := btrim(p_list_name);
  v_rows jsonb;
  v_total int;
  v_added int;
begin
  if not private.can_edit(p_org) then
    raise exception 'You cannot import contacts into this workspace' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 2000 then
    raise exception 'An import must have between 1 and 2,000 contacts';
  end if;
  -- One import at a time per workspace, so the limit below cannot be raced past.
  perform pg_advisory_xact_lock(hashtextextended(p_org::text, 1));

  -- Tidy the rows, drop repeats, then leave out everyone on the do-not-email list.
  with cleaned as (
    select distinct on (lower(btrim(r.email)))
      lower(btrim(r.email)) as email,
      btrim(coalesce(r.first_name, '')) as first_name,
      btrim(coalesce(r.last_name, '')) as last_name
    from jsonb_to_recordset(p_rows) as r(email text, first_name text, last_name text)
    order by lower(btrim(r.email))
  )
  select count(*),
         coalesce(jsonb_agg(to_jsonb(c)) filter (where not exists (
           select 1 from public.suppressions s where s.org_id = p_org and s.email = c.email)), '[]'::jsonb)
  into v_total, v_rows
  from cleaned c;

  select l.id into v_list from public.lists l where l.org_id = p_org and lower(l.name) = lower(v_name);
  if v_list is null then
    insert into public.lists (org_id, name) values (p_org, v_name) returning id into v_list;
  end if;

  insert into public.contacts (org_id, email, first_name, last_name, consent_source, consent_note)
    select p_org, r.email, r.first_name, r.last_name, p_consent_source, btrim(coalesce(p_consent_note, ''))
    from jsonb_to_recordset(v_rows) as r(email text, first_name text, last_name text)
    on conflict (org_id, email) do nothing; -- keep what we already know, including the first consent record
  get diagnostics v_added = row_count;

  if (select count(*) from public.contacts c where c.org_id = p_org) > 5000 then
    raise exception 'A workspace can hold up to 5,000 contacts';
  end if;

  insert into public.list_contacts (org_id, list_id, contact_id)
    select p_org, v_list, c.id
    from public.contacts c join jsonb_to_recordset(v_rows) as r(email text) on r.email = c.email
    where c.org_id = p_org
    on conflict do nothing;

  return query select v_list, v_added,
    jsonb_array_length(v_rows) - v_added, v_total - jsonb_array_length(v_rows);
end $$;

create or replace function public.search_contacts(p_org uuid, p_search text, p_list uuid, p_limit int, p_offset int)
returns table (id uuid, email text, first_name text, last_name text, consent_source text, consent_note text,
               created_at timestamptz, blocked_reason text, total bigint)
language sql stable security invoker set search_path = '' as $$
  select c.id, c.email, c.first_name, c.last_name, c.consent_source, c.consent_note, c.created_at,
         s.reason, count(*) over ()
  from public.contacts c
  left join public.suppressions s on s.org_id = c.org_id and s.email = c.email
  where c.org_id = p_org
    -- position() instead of LIKE, so % and _ in a search mean themselves
    and (coalesce(p_search, '') = ''
         or position(lower(p_search) in lower(c.email || ' ' || c.first_name || ' ' || c.last_name)) > 0)
    and (p_list is null or exists (
      select 1 from public.list_contacts lc where lc.list_id = p_list and lc.contact_id = c.id))
  order by c.email
  limit least(greatest(p_limit, 1), 5000) offset greatest(p_offset, 0);
$$;

create or replace function public.list_summaries(p_org uuid)
returns table (id uuid, name text, contacts bigint)
language sql stable security invoker set search_path = '' as $$
  select l.id, l.name, count(lc.contact_id)
  from public.lists l left join public.list_contacts lc on lc.list_id = l.id
  where l.org_id = p_org
  group by l.id, l.name
  order by lower(l.name);
$$;

-- Returns false when nothing was deleted, so the app can say so.
create or replace function public.delete_contact(p_id uuid) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.contacts c where c.id = p_id;
  return found;
end $$;

-- Puts someone on the do-not-email list. There is deliberately no function to take them off.
create or replace function public.block_contact(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
  v_email text;
begin
  select c.org_id, c.email into v_org, v_email from public.contacts c where c.id = p_id;
  if v_org is null or not private.can_edit(v_org) then return false; end if;
  insert into public.suppressions (org_id, email, reason) values (v_org, v_email, 'manual') on conflict do nothing;
  return true;
end $$;

-- Gives the signed-in person a workspace with invented contacts. Returns the one they have if it exists.
create or replace function public.create_demo_workspace() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_guest boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  v_org uuid;
begin
  if v_user is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0)); -- a double click must not create two

  select m.org_id into v_org
  from public.memberships m join public.organizations o on o.id = m.org_id
  where m.user_id = v_user and (o.expires_at is null or o.expires_at > now())
  order by o.created_at limit 1;
  if v_org is not null then return v_org; end if;

  insert into public.organizations (name, postal_address, is_demo, expires_at)
    values ('Riverside Community Garden', '100 Example Street, Springfield, IL 62701', true, case when v_guest then now() + interval '24 hours' end)
    returning id into v_org;
  insert into public.memberships (org_id, user_id, role) values (v_org, v_user, 'owner');

  perform public.import_contacts(v_org, 'Garden members', 'member', 'Joined at the spring open day', '[
    {"email":"amara.okafor@example.com","first_name":"Amara","last_name":"Okafor"},
    {"email":"ben.hartley@example.com","first_name":"Ben","last_name":"Hartley"},
    {"email":"chitra.rao@example.org","first_name":"Chitra","last_name":"Rao"},
    {"email":"diego.salas@example.net","first_name":"Diego","last_name":"Salas"},
    {"email":"elin.berg@example.com","first_name":"Elin","last_name":"Berg"},
    {"email":"farah.n@example.org","first_name":"Farah","last_name":""},
    {"email":"george.p@example.com","first_name":"","last_name":""},
    {"email":"hana.sato@example.net","first_name":"Hana","last_name":"Sato"}
  ]'::jsonb);
  insert into public.suppressions (org_id, email, reason) values
    (v_org, 'hana.sato@example.net', 'unsubscribed'),
    (v_org, 'ivan.petrov@example.com', 'unsubscribed');
  return v_org;
end $$;

revoke all on function
  public.check_import(uuid, text[]), public.import_contacts(uuid, text, text, text, jsonb),
  public.search_contacts(uuid, text, uuid, int, int), public.list_summaries(uuid),
  public.delete_contact(uuid), public.block_contact(uuid), public.create_demo_workspace()
from public, anon;
grant execute on function
  public.check_import(uuid, text[]), public.import_contacts(uuid, text, text, text, jsonb),
  public.search_contacts(uuid, text, uuid, int, int), public.list_summaries(uuid),
  public.delete_contact(uuid), public.block_contact(uuid), public.create_demo_workspace()
to authenticated;
