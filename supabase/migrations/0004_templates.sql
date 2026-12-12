-- 0004_templates: reusable emails, stored as a list of simple blocks (heading, text, image, button, divider).
-- Run after 0003. Safe to run more than once.

create table if not exists public.templates (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 100),
  subject    text not null default '' check (char_length(subject) <= 200),
  preheader  text not null default '' check (char_length(preheader) <= 200),
  -- The app checks the shape of each block every time it reads or writes one.
  blocks     jsonb not null default '[]' check (jsonb_typeof(blocks) = 'array' and octet_length(blocks::text) <= 100000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id)
);

alter table public.templates enable row level security;
revoke all on public.templates from anon, authenticated;
grant select, delete on public.templates to authenticated;

drop policy if exists "Members read templates" on public.templates;
create policy "Members read templates" on public.templates
  for select to authenticated using (private.is_member(org_id));
drop policy if exists "Editors delete templates" on public.templates;
create policy "Editors delete templates" on public.templates
  for delete to authenticated using (private.can_edit(org_id));

-- Creates a template when p_id is null, otherwise updates it.
create or replace function public.save_template(
  p_org uuid, p_id uuid, p_name text, p_subject text, p_preheader text, p_blocks jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if not private.can_edit(p_org) then
    raise exception 'You cannot change templates in this workspace' using errcode = '42501';
  end if;
  if p_id is null then
    perform pg_advisory_xact_lock(hashtextextended(p_org::text, 2));
    if (select count(*) from public.templates t where t.org_id = p_org) >= 100 then
      raise exception 'A workspace can hold up to 100 templates';
    end if;
    insert into public.templates (org_id, name, subject, preheader, blocks)
      values (p_org, btrim(p_name), btrim(p_subject), btrim(p_preheader), p_blocks)
      returning id into v_id;
  else
    update public.templates t
      set name = btrim(p_name), subject = btrim(p_subject), preheader = btrim(p_preheader),
          blocks = p_blocks, updated_at = now()
      where t.id = p_id and t.org_id = p_org
      returning t.id into v_id;
    if v_id is null then
      raise exception 'This template no longer exists';
    end if;
  end if;
  return v_id;
end $$;

create or replace function public.list_templates(p_org uuid)
returns table (id uuid, name text, subject text, updated_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select t.id, t.name, t.subject, t.updated_at from public.templates t
  where t.org_id = p_org order by t.updated_at desc, t.id;
$$;

create or replace function public.get_template(p_org uuid, p_id uuid)
returns table (id uuid, name text, subject text, preheader text, blocks jsonb)
language sql stable security invoker set search_path = '' as $$
  select t.id, t.name, t.subject, t.preheader, t.blocks from public.templates t
  where t.org_id = p_org and t.id = p_id;
$$;

create or replace function public.delete_template(p_id uuid) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.templates t where t.id = p_id;
  return found;
end $$;

revoke all on function
  public.save_template(uuid, uuid, text, text, text, jsonb), public.list_templates(uuid),
  public.get_template(uuid, uuid), public.delete_template(uuid)
from public, anon;
grant execute on function
  public.save_template(uuid, uuid, text, text, text, jsonb), public.list_templates(uuid),
  public.get_template(uuid, uuid), public.delete_template(uuid)
to authenticated;
