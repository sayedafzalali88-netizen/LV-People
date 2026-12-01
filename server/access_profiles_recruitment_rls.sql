-- Access profiles, Recruitment: a person who holds a profile with a recruitment special action (manage / approve)
-- may save the recruitment data (store RC: requisitions, vacancies, candidates, interviews, offers), whatever the login role is.
-- Recruitment is for the whole company: the data is kept as a few big lists in one store, so the database cannot tell
-- the branch of a candidate; a branch limit is therefore not offered in the profile.
-- Reading is not changed. Deleting is still refused for everybody except HR and Admin.
-- Needs access_profiles_payroll_rls.sql first (app_private.ap_can_any and the guard line it adds). Safe to run again.
drop policy if exists store_write_ap_rc_add on public.app_store;
drop policy if exists store_write_ap_rc_change on public.app_store;
create policy store_write_ap_rc_add on public.app_store for insert to authenticated
  with check (client_id = (select app_private.my_client()) and store = 'RC'
    and app_private.ap_can_any('recruit', array['manage','approve']));
create policy store_write_ap_rc_change on public.app_store for update to authenticated
  using (client_id = (select app_private.my_client()) and store = 'RC'
    and app_private.ap_can_any('recruit', array['manage','approve']))
  with check (client_id = (select app_private.my_client()) and store = 'RC'
    and app_private.ap_can_any('recruit', array['manage','approve']));

do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  a2 text := 'if app_private.ap_payroll_store(new.store) and app_private.ap_payroll_ok() then return new; end if;';
  add2 text := $add$

  if new.store = 'RC' and app_private.ap_can_any('recruit', array['manage','approve']) then return new; end if;$add$;
begin
  if position('ap_can_any(''recruit''' in def) > 0 then return; end if;
  if position(a2 in def) = 0 then raise exception 'store_guard has changed: the payroll rule (run access_profiles_payroll_rls.sql first) was not found'; end if;
  execute replace(def, a2, a2 || add2);
end $m$;
