-- Access profiles, Course training: the profile ticks "Assign courses", "Check course test answers" and
-- "Make and change courses" are accepted by the server too. The old list (LRNR) keeps working.
-- Needs course_rights.sql and access_profiles_rls.sql (app_private.ap_can) first.
-- Applied to the live database on 2026-12-01. Safe to run again. No data is changed.
create or replace function app_private.course_right(p_kind text) returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.my_num() is not null and (
    exists (select 1 from public.app_store a where a.client_id = app_private.my_client()
      and a.store = 'LRNR' and a.key = 'k:' || p_kind and jsonb_typeof(a.data) = 'array' and a.data @> to_jsonb(app_private.my_num()))
    or app_private.ap_can('training', case p_kind when 'assign' then 'cassign' when 'check' then 'ccheck' end))
$$;

drop policy if exists store_write_ap_course_add on public.app_store;
drop policy if exists store_write_ap_course_change on public.app_store;
create policy store_write_ap_course_add on public.app_store for insert to authenticated
  with check (client_id = (select app_private.my_client()) and store = 'SLC' and app_private.ap_can('training','cmake'));
create policy store_write_ap_course_change on public.app_store for update to authenticated
  using (client_id = (select app_private.my_client()) and store = 'SLC' and app_private.ap_can('training','cmake'))
  with check (client_id = (select app_private.my_client()) and store = 'SLC' and app_private.ap_can('training','cmake'));

do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  a1 text := 'if app_private.ap_mod_ok(new.store) then return new; end if;';
  add1 text := $add$

  if new.store = 'SLC' and app_private.ap_can('training','cmake') then return new; end if;$add$;
begin
  if position('ap_can(''training'',''cmake'')' in def) > 0 then return; end if;
  if position(a1 in def) = 0 then raise exception 'store_guard has changed: the module rule (access_profiles_modules_rls.sql) was not found'; end if;
  execute replace(def, a1, a1 || add1);
end $m$;
