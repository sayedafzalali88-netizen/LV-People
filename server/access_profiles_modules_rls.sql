-- Access profiles, the remaining modules (Workforce, Decision register, CRM, Marketing, Library, Exits, Assets, Engage, Performance, Support).
-- A person who holds a profile with the special action "manage" for one of these modules may save the records of THAT module
-- (the store lists below), whatever the login role is. Performance needs a profile with Add or Edit, Support (knowledge base) needs Edit.
-- Stock review has no stored data yet, Cockpit and Analytics only read, so they need nothing here.
-- Reading is not changed. Deleting is still refused for everybody except HR and Admin.
-- Needs access_profiles_payroll_rls.sql and access_profiles_recruitment_rls.sql first. Safe to run again. No data is changed.
create or replace function app_private.ap_can_mod(p_page text, p_sps text[], p_acts text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  c uuid := app_private.my_client();
  me int := app_private.my_num();
  dn int;
  ids int[];
  today text := to_char((now() at time zone 'Asia/Kolkata')::date, 'YYYY-MM-DD');
begin
  if c is null or me is null or p_page is null then return false; end if;
  select d.num_id into dn from public.employees e join public.designations d on d.id = e.designation_id
   where e.id = app_private.my_employee();
  select coalesce(array_agg(distinct q.x::int), '{}') into ids from (
    select jsonb_array_elements_text(a.data->'profiles') as x from public.app_store a
     where a.client_id = c and a.store = 'SRC.adesg' and dn is not null and (a.data->>'desig')::int = dn
    union all
    select a.data->>'prof' as x from public.app_store a
     where a.client_id = c and a.store = 'SRC.aper' and (a.data->>'emp')::int = me
       and (coalesce(a.data->>'till', '') = '' or a.data->>'till' >= today)
       and (coalesce(a.data->>'from', '') = '' or a.data->>'from' <= today)
  ) q;
  return exists (
    select 1 from public.app_store p
     where p.client_id = c and p.store = 'SRC.aprof' and coalesce(p.data->>'on', 'true') <> 'false'
       and (p.data->>'id')::int = any(ids)
       and exists (select 1 from jsonb_array_elements(coalesce(p.data->'items', '[]'::jsonb)) it
                    where it->>'page' = p_page
                      and ((it->'sp') ?| p_sps
                           or exists (select 1 from regexp_split_to_table(coalesce(p_acts, ''), '') l
                                       where position(l in coalesce(it->>'acts', '')) > 0))));
end $$;
revoke all on function app_private.ap_can_mod(text, text[], text) from public, anon;
grant execute on function app_private.ap_can_mod(text, text[], text) to authenticated;

create or replace function app_private.ap_mod_ok(p_store text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when p_store = any(array['KYC','UREQ','SRC.uniform','SRC.plan']) then app_private.ap_can_mod('workforce', array['manage'], '')
    when p_store = any(array['DEC','MTG','STKA']) then app_private.ap_can_mod('decision', array['manage'], '')
    when p_store = any(array['FBT','FBF','CFB','CMP']) then app_private.ap_can_mod('crm', array['manage'], '')
    when p_store = any(array['SRC.content','SRC.campaign','SRC.post','SRC.creview','SRC.audience','SRC.audch']) then app_private.ap_can_mod('marketing', array['manage'], '')
    when p_store = 'DOCS' then app_private.ap_can_mod('library', array['manage'], '')
    when p_store = any(array['XRES','XIT','XQT']) then app_private.ap_can_mod('requests', array['manage'], '')
    when p_store = any(array['AST','AIS','AREQ']) then app_private.ap_can_mod('assets', array['manage'], '')
    when p_store = any(array['NTC','POLL','LETTERS','LTR','LTC','LTI']) then app_private.ap_can_mod('engage', array['manage'], '')
    when p_store = any(array['MRATE','KFS','KRULES','CT','AUD','SURV','POLLS','SRC.pip','SRC.counsel']) then app_private.ap_can_mod('pms', array[]::text[], 'AE')
    when p_store = 'KBA' then app_private.ap_can_mod('support', array[]::text[], 'E')
    else false end $$;
revoke all on function app_private.ap_mod_ok(text) from public, anon;
grant execute on function app_private.ap_mod_ok(text) to authenticated;

drop policy if exists store_write_ap_mod_add on public.app_store;
drop policy if exists store_write_ap_mod_change on public.app_store;
create policy store_write_ap_mod_add on public.app_store for insert to authenticated
  with check (client_id = (select app_private.my_client()) and app_private.ap_mod_ok(store));
create policy store_write_ap_mod_change on public.app_store for update to authenticated
  using (client_id = (select app_private.my_client()) and app_private.ap_mod_ok(store))
  with check (client_id = (select app_private.my_client()) and app_private.ap_mod_ok(store));

do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  a1 text := 'if new.store = ''RC'' and app_private.ap_can_any(''recruit'', array[''manage'',''approve'']) then return new; end if;';
  add1 text := $add$

  if app_private.ap_mod_ok(new.store) then return new; end if;$add$;
begin
  if position('ap_mod_ok' in def) > 0 then return; end if;
  if position(a1 in def) = 0 then raise exception 'store_guard has changed: the recruitment rule (run access_profiles_recruitment_rls.sql first) was not found'; end if;
  execute replace(def, a1, a1 || add1);
end $m$;
