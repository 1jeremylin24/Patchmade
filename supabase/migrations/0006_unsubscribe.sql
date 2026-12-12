-- 0006_unsubscribe: the public unsubscribe link, the people in a campaign, and pretend results for demos.
-- Run after 0005. Safe to run more than once.

-- These two are the only functions someone who isn't signed in may call. The token is a random id from
-- their own email, so it can't be guessed, and it reveals nothing beyond who sent that email.
create or replace function public.unsubscribe_details(p_token uuid)
returns table (sender_name text, masked_email text, done boolean)
language sql stable security definer set search_path = '' as $$
  select c.sender_name, left(r.email, 1) || '***' || substring(r.email from '@.*$'), r.unsubscribed_at is not null
  from public.campaign_recipients r join public.campaigns c on c.id = r.campaign_id
  where r.token = p_token;
$$;

-- Takes effect at once for every campaign from this organization. Doing it twice is harmless.
create or replace function public.unsubscribe(p_token uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
  v_email text;
begin
  update public.campaign_recipients r set unsubscribed_at = coalesce(r.unsubscribed_at, now())
    where r.token = p_token returning r.org_id, r.email into v_org, v_email;
  if v_org is null then return false; end if;
  insert into public.suppressions (org_id, email, reason) values (v_org, v_email, 'unsubscribed')
    on conflict do nothing;
  return true;
end $$;

-- People with something to look at come first.
create or replace function public.list_recipients(p_org uuid, p_campaign uuid, p_limit int)
returns table (email text, first_name text, last_name text, status text, unsubscribed boolean, token uuid)
language sql stable security invoker set search_path = '' as $$
  select r.email, r.first_name, r.last_name, r.status, r.unsubscribed_at is not null, r.token
  from public.campaign_recipients r
  where r.org_id = p_org and r.campaign_id = p_campaign
  order by (r.status = 'delivered' and r.unsubscribed_at is null), r.email
  limit least(greatest(p_limit, 1), 200);
$$;

-- For showing in class what a bounce or a spam complaint does. Only works in demo workspaces.
create or replace function public.pretend_result(p_campaign uuid, p_email text, p_result text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
begin
  select c.org_id into v_org from public.campaigns c join public.organizations o on o.id = c.org_id
    where c.id = p_campaign and o.is_demo;
  if v_org is null or not private.can_edit(v_org) or p_result not in ('bounced', 'complained') then
    return false;
  end if;
  update public.campaign_recipients r set status = p_result
    where r.campaign_id = p_campaign and r.email = p_email and r.status = 'delivered';
  if not found then return false; end if;
  insert into public.suppressions (org_id, email, reason) values (v_org, p_email, p_result) on conflict do nothing;
  return true;
end $$;

revoke all on function
  public.unsubscribe_details(uuid), public.unsubscribe(uuid),
  public.list_recipients(uuid, uuid, int), public.pretend_result(uuid, text, text)
from public, anon;
grant execute on function public.unsubscribe_details(uuid), public.unsubscribe(uuid) to anon, authenticated;
grant execute on function public.list_recipients(uuid, uuid, int), public.pretend_result(uuid, text, text) to authenticated;
