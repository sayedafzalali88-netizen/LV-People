-- A reporting manager can add and change shift assignments (ASSIGN), the date wise weekly off (WOD)
-- and its history (WOH), for the own team only (direct and indirect reportees, reporting or functional manager).
-- The app also limits the manager to months whose attendance is not processed. Delete is not allowed to a manager.
-- Run once. Safe to run again. No data is changed.
create or replace function app_private.my_team_num(p text) returns boolean
language sql stable security definer set search_path to '' as $function$
  with recursive me as (
    select p2.employee_id, p2.client_id from public.profiles p2
     where p2.user_id = (select auth.uid()) and p2.role = 'manager' and p2.active
  ), team as (
    select e.id, e.num_id from public.employees e, me
     where e.client_id = me.client_id and (e.manager_id = me.employee_id or e.functional_manager_id = me.employee_id)
    union
    select e.id, e.num_id from public.employees e join team t on (e.manager_id = t.id or e.functional_manager_id = t.id), me
     where e.client_id = me.client_id
  )
  select exists (select 1 from team, me where team.num_id::text = p and team.id <> me.employee_id)
$function$;
revoke all on function app_private.my_team_num(text) from public;
grant execute on function app_private.my_team_num(text) to authenticated;

drop policy if exists store_write_assign on public.app_store;
drop policy if exists store_write_assign_add on public.app_store;
drop policy if exists store_write_assign_change on public.app_store;
create policy store_write_assign_add on public.app_store
  for insert
  with check (client_id = app_private.my_client() and store in ('ASSIGN','WOD','WOH') and app_private.my_team_num(data->>'emp'));
create policy store_write_assign_change on public.app_store
  for update
  using (client_id = app_private.my_client() and store in ('ASSIGN','WOD','WOH') and app_private.my_team_num(data->>'emp'))
  with check (client_id = app_private.my_client() and store in ('ASSIGN','WOD','WOH') and app_private.my_team_num(data->>'emp'));
