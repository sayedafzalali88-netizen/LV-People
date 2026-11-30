-- Access profiles, Attendance. Two rules, both checked against the scope of the profile in the database:
--  1. "approve": a person who holds a profile with the attendance action "approve" may take an attendance request
--     (regularization, on duty: store AR) of a person in the profile's scope from "Pending RM" to "Pending HR" or "Rejected",
--     the reporting manager step, even when that person is not the reporting manager of the requester.
--  2. "shift": the same kind of person may add and change shift assignments (ASSIGN), date wise weekly off (WOD) and its
--     history (WOH) of the people in the scope. Delete is not allowed (as for the reporting manager).
-- Needs access_profiles_leave_rls.sql first (app_private.ap_scope_ok). The other checks of the guard still run.
-- Safe to run again. No data is changed.
drop policy if exists store_write_ap_shift_add on public.app_store;
drop policy if exists store_write_ap_shift_change on public.app_store;
create policy store_write_ap_shift_add on public.app_store for insert to authenticated
  with check (client_id = (select app_private.my_client()) and store in ('ASSIGN','WOD','WOH')
    and case when (data->>'emp') ~ '^\d+$' then app_private.ap_scope_ok('attendance', 'shift', (data->>'emp')::int) else false end);
create policy store_write_ap_shift_change on public.app_store for update to authenticated
  using (client_id = (select app_private.my_client()) and store in ('ASSIGN','WOD','WOH')
    and case when (data->>'emp') ~ '^\d+$' then app_private.ap_scope_ok('attendance', 'shift', (data->>'emp')::int) else false end)
  with check (client_id = (select app_private.my_client()) and store in ('ASSIGN','WOD','WOH')
    and case when (data->>'emp') ~ '^\d+$' then app_private.ap_scope_ok('attendance', 'shift', (data->>'emp')::int) else false end);

do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  a1 text := 'and app_private.ap_scope_ok(''leave'', ''approve'', who) then return new; end if;';
  add1 text := $add$

  if not mine and new.store = 'AR' and st_old = 'Pending RM' and st_new = any(array['Pending HR','Rejected'])
     and app_private.ap_scope_ok('attendance', 'approve', who) then return new; end if;$add$;
  a2 text := 'if app_private.ap_payroll_store(new.store) and app_private.ap_payroll_ok() then return new; end if;';
  add2 text := $add$

  if new.store in ('ASSIGN','WOD','WOH') and (new.data->>'emp') ~ '^\d+$'
     and app_private.ap_scope_ok('attendance', 'shift', (new.data->>'emp')::int) then return new; end if;$add$;
begin
  if position('ap_scope_ok(''attendance''' in def) > 0 then return; end if;
  if position(a1 in def) = 0 then raise exception 'store_guard has changed: the leave rule (run access_profiles_leave_rls.sql first) was not found'; end if;
  if position(a2 in def) = 0 then raise exception 'store_guard has changed: the payroll rule (run access_profiles_payroll_rls.sql first) was not found'; end if;
  def := replace(def, a1, a1 || add1);
  def := replace(def, a2, a2 || add2);
  execute def;
end $m$;
