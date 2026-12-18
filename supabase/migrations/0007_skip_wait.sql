-- 0007_skip_wait: lets someone showing the demo skip the five-minute wait. Run after 0006. Safe to run more than once.

-- Only works in demo workspaces, where sending is simulated. Real campaigns must always wait, so they can be undone.
create or replace function public.skip_wait(p_campaign uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
begin
  select c.org_id into v_org from public.campaigns c join public.organizations o on o.id = c.org_id
    where c.id = p_campaign and o.is_demo;
  if v_org is null or not private.can_edit(v_org) then return false; end if;
  update public.campaigns c set send_at = now() where c.id = p_campaign and c.status = 'scheduled';
  if not found then return false; end if;
  -- Run the simulated sender now instead of waiting up to a minute for the scheduler.
  perform private.process_campaigns();
  return true;
end $$;
revoke all on function public.skip_wait(uuid) from public, anon;
grant execute on function public.skip_wait(uuid) to authenticated;
