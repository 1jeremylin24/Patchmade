-- 0005_campaigns: campaigns, who each one goes to, undo and stop, and the SIMULATED sender.
-- Nothing here can send email. Run after 0004. Safe to run more than once.

create table if not exists public.campaigns (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations (id) on delete cascade,
  -- The browser picks this before the first click, so a double click can't create two campaigns.
  request_key    uuid not null,
  status         text not null default 'scheduled' check (status in ('scheduled', 'sending', 'sent', 'cancelled', 'stopped')),
  send_at        timestamptz not null,
  finished_at    timestamptz,
  created_at     timestamptz not null default now(),
  -- Copies, not links: editing the template or list later must not change what was approved.
  template_name  text not null,
  list_name      text not null,
  subject        text not null,
  preheader      text not null,
  blocks         jsonb not null,
  sender_name    text not null,
  postal_address text not null,
  unique (org_id, id),
  unique (org_id, request_key)
);
create index if not exists campaigns_due_idx on public.campaigns (send_at) where status in ('scheduled', 'sending');

create table if not exists public.campaign_recipients (
  org_id       uuid not null,
  campaign_id  uuid not null,
  email        text not null,
  first_name   text not null default '',
  last_name    text not null default '',
  status       text not null default 'queued' check (status in ('queued', 'delivered', 'bounced', 'complained', 'skipped')),
  processed_at timestamptz,
  -- Goes in this person's unsubscribe link.
  token        uuid not null unique default gen_random_uuid(),
  unsubscribed_at timestamptz,
  -- One row per person per campaign. This is what makes a double send impossible.
  primary key (campaign_id, email),
  foreign key (org_id, campaign_id) references public.campaigns (org_id, id) on delete cascade
);
create index if not exists campaign_recipients_recent_idx on public.campaign_recipients (org_id, email, processed_at);

alter table public.campaigns enable row level security;
alter table public.campaign_recipients enable row level security;
revoke all on public.campaigns, public.campaign_recipients from anon, authenticated;
grant select on public.campaigns, public.campaign_recipients to authenticated;

drop policy if exists "Members read campaigns" on public.campaigns;
create policy "Members read campaigns" on public.campaigns
  for select to authenticated using (private.is_member(org_id));
drop policy if exists "Members read campaign recipients" on public.campaign_recipients;
create policy "Members read campaign recipients" on public.campaign_recipients
  for select to authenticated using (private.is_member(org_id));

-- Who a campaign to this list would reach. Shown before sending.
create or replace function public.preview_audience(p_org uuid, p_list uuid)
returns table (recipients int, blocked int, emailed_recently int, nameless int)
language sql stable security invoker set search_path = '' as $$
  with people as (
    select c.email, c.first_name,
      exists (select 1 from public.suppressions s where s.org_id = c.org_id and s.email = c.email) as is_blocked
    from public.list_contacts lc join public.contacts c on c.id = lc.contact_id
    where lc.org_id = p_org and lc.list_id = p_list
  )
  select (count(*) filter (where not is_blocked))::int,
         (count(*) filter (where is_blocked))::int,
         (count(*) filter (where not is_blocked and exists (
           select 1 from public.campaign_recipients r join public.campaigns c on c.id = r.campaign_id
           where r.org_id = p_org and r.email = people.email
             and (r.processed_at > now() - interval '24 hours' and r.status <> 'skipped'
                  or r.status = 'queued' and c.status in ('scheduled', 'sending')))))::int,
         (count(*) filter (where not is_blocked and first_name = ''))::int
  from people;
$$;

-- Freezes the content and the audience. Every campaign waits at least five minutes, so it can be undone.
create or replace function public.create_campaign(
  p_org uuid, p_request_key uuid, p_template uuid, p_list uuid, p_send_at timestamptz
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_count int;
begin
  if not private.can_edit(p_org) then
    raise exception 'You cannot send from this workspace' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_org::text, 3));
  select c.id into v_id from public.campaigns c where c.org_id = p_org and c.request_key = p_request_key;
  if v_id is not null then return v_id; end if;

  if (select count(*) from public.campaigns c where c.org_id = p_org) >= 50 then
    raise exception 'A workspace can hold up to 50 campaigns';
  end if;
  if p_send_at > now() + interval '30 days' then
    raise exception 'Choose a time within the next 30 days';
  end if;

  insert into public.campaigns
    (org_id, request_key, send_at, template_name, list_name, subject, preheader, blocks, sender_name, postal_address)
    select p_org, p_request_key, greatest(coalesce(p_send_at, now()), now() + interval '5 minutes'),
           t.name, l.name, t.subject, t.preheader, t.blocks, o.name, o.postal_address
    from public.templates t
    join public.lists l on l.org_id = t.org_id and l.id = p_list
    join public.organizations o on o.id = t.org_id
    where t.org_id = p_org and t.id = p_template
    returning id into v_id;
  if v_id is null then
    raise exception 'That template or list no longer exists';
  end if;

  insert into public.campaign_recipients (org_id, campaign_id, email, first_name, last_name)
    select p_org, v_id, c.email, c.first_name, c.last_name
    from public.list_contacts lc join public.contacts c on c.id = lc.contact_id
    where lc.org_id = p_org and lc.list_id = p_list
      and not exists (select 1 from public.suppressions s where s.org_id = p_org and s.email = c.email);
  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'There is nobody on this list who can be emailed';
  end if;
  return v_id;
end $$;

-- Undo before it starts, or stop it partway. Returns the new status, or null if it was too late.
create or replace function public.stop_campaign(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
  v_status text;
begin
  -- "for update" waits for a batch that is being sent right now, then stops the rest.
  select c.org_id, c.status into v_org, v_status from public.campaigns c where c.id = p_id for update;
  if v_org is null or not private.can_edit(v_org) or v_status not in ('scheduled', 'sending') then
    return null;
  end if;
  v_status := case v_status when 'scheduled' then 'cancelled' else 'stopped' end;
  update public.campaigns c set status = v_status, finished_at = now() where c.id = p_id;
  update public.campaign_recipients r set status = 'skipped', processed_at = now()
    where r.campaign_id = p_id and r.status = 'queued';
  return v_status;
end $$;

-- SIMULATED sending, run every minute by the scheduler. It records what might have happened to each email.
-- The real sender must keep the same order: lock the campaign, claim rows, check the do-not-email list, then act.
create or replace function private.process_campaigns(p_batch int default 500) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.campaigns;
begin
  for v in
    select * from public.campaigns c
    where c.status in ('scheduled', 'sending') and c.send_at <= now()
      -- Made-up results must never touch a real customer's campaign or block their contacts.
      and exists (select 1 from public.organizations o where o.id = c.org_id and o.is_demo)
    order by c.send_at
    for update skip locked -- a second run at the same moment leaves these alone
  loop
    update public.campaigns c set status = 'sending' where c.id = v.id and c.status = 'scheduled';

    with claimed as (
      select r.email from public.campaign_recipients r
      where r.campaign_id = v.id and r.status = 'queued'
      order by r.email limit p_batch for update
    )
    update public.campaign_recipients r
    set processed_at = now(),
        status = case
          -- Someone may have unsubscribed after the campaign was approved.
          when exists (select 1 from public.suppressions s where s.org_id = v.org_id and s.email = r.email) then 'skipped'
          -- Made-up but repeatable results: about 3 in 100 bounce and 1 in 200 complain.
          when abs(hashtextextended(r.email, 7) % 1000) < 30 then 'bounced'
          when abs(hashtextextended(r.email, 7) % 1000) < 35 then 'complained'
          else 'delivered'
        end
    from claimed where r.campaign_id = v.id and r.email = claimed.email;

    -- Addresses that bounce or complain must never be emailed again.
    insert into public.suppressions (org_id, email, reason)
      select r.org_id, r.email, r.status from public.campaign_recipients r
      where r.campaign_id = v.id and r.status in ('bounced', 'complained')
      on conflict do nothing;

    update public.campaigns c set status = 'sent', finished_at = now()
    where c.id = v.id and not exists (
      select 1 from public.campaign_recipients r where r.campaign_id = v.id and r.status = 'queued');
  end loop;
end $$;
revoke all on function private.process_campaigns(int) from public;

create or replace function public.list_campaigns(p_org uuid)
returns table (id uuid, status text, send_at timestamptz, finished_at timestamptz, template_name text, list_name text,
               subject text, recipients int, queued int, delivered int, bounced int, complained int, skipped int, unsubscribed int)
language sql stable security invoker set search_path = '' as $$
  select c.id, c.status, c.send_at, c.finished_at, c.template_name, c.list_name, c.subject,
    count(r.email)::int,
    (count(*) filter (where r.status = 'queued'))::int,
    (count(*) filter (where r.status = 'delivered'))::int,
    (count(*) filter (where r.status = 'bounced'))::int,
    (count(*) filter (where r.status = 'complained'))::int,
    (count(*) filter (where r.status = 'skipped'))::int,
    (count(*) filter (where r.unsubscribed_at is not null))::int
  from public.campaigns c left join public.campaign_recipients r on r.campaign_id = c.id
  where c.org_id = p_org
  group by c.id
  order by c.created_at desc, c.id;
$$;

revoke all on function
  public.preview_audience(uuid, uuid), public.create_campaign(uuid, uuid, uuid, uuid, timestamptz),
  public.stop_campaign(uuid), public.list_campaigns(uuid)
from public, anon;
grant execute on function
  public.preview_audience(uuid, uuid), public.create_campaign(uuid, uuid, uuid, uuid, timestamptz),
  public.stop_campaign(uuid), public.list_campaigns(uuid)
to authenticated;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('simulate-campaigns', '* * * * *', 'select private.process_campaigns()');
  end if;
end $$;
