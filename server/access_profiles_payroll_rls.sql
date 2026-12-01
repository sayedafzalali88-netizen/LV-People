-- Access profiles, Payroll: a person who holds a profile with a payroll special action (process / approve / settle)
-- may save the payroll records (the stores listed below), whatever the login role is.
-- Reading is not changed. Deleting is still refused for everybody except HR and Admin.
-- Like the training rule (access_profiles_rls.sql) this is a store-level rule: the screens decide which of the
-- three actions a person has; the database only asks "does this person hold a payroll right in a profile".
-- Run access_profiles_rls.sql first (it creates app_private.ap_can). Safe to run again. No data is changed.
create or replace function app_private.ap_can_any(p_page text, p_sps text[]) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  c uuid := app_private.my_client();
  me int := app_private.my_num();
  dn int;
  ids int[];
  today text := to_char((now() at time zone 'Asia/Kolkata')::date, 'YYYY-MM-DD');
begin
  if c is null or me is null or p_page is null or p_sps is null then return false; end if;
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
                    where it->>'page' = p_page and (it->'sp') ?| p_sps));
end $$;
revoke all on function app_private.ap_can_any(text, text[]) from public, anon;
grant execute on function app_private.ap_can_any(text, text[]) to authenticated;

create or replace function app_private.ap_payroll_store(p text) returns boolean language sql immutable set search_path = '' as $$
  select p = any(array['PHEADS','STAT','STATV','PAYRUN','ADJHEADS','ADVPOL','SALM','ADJ','ADV','FS','INCASG','INCS','INCREG','ENC','STATA',
    'BANK','VARS','ATTP','PAY','PAYB','OTL','HOLD','HOLDREL','SSTR','SALREV','ECTC','MINW','MINWSK','MINWZ','OFFPAY','ALWR','ATTWV','ATTARR',
    'PVER','TDSD']) $$;

create or replace function app_private.ap_payroll_ok() returns boolean language sql stable security definer set search_path = '' as $$
  select app_private.ap_can_any('payroll', array['process','approve','settle']) $$;
revoke all on function app_private.ap_payroll_ok() from public, anon;
grant execute on function app_private.ap_payroll_ok() to authenticated;

drop policy if exists store_write_ap_add on public.app_store;
drop policy if exists store_write_ap_change on public.app_store;
create policy store_write_ap_add on public.app_store for insert to authenticated
  with check (client_id = (select app_private.my_client()) and app_private.ap_payroll_store(store) and app_private.ap_payroll_ok());
create policy store_write_ap_change on public.app_store for update to authenticated
  using (client_id = (select app_private.my_client()) and app_private.ap_payroll_store(store) and app_private.ap_payroll_ok())
  with check (client_id = (select app_private.my_client()) and app_private.ap_payroll_store(store) and app_private.ap_payroll_ok());

-- the guard: payroll records written by a profile holder pass (the rest of the guard is not touched)
do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  anchor text := 'if tg_op = ''DELETE'' then raise exception ''Not allowed''; end if;';
  add text := $add$

  if app_private.ap_payroll_store(new.store) and app_private.ap_payroll_ok() then return new; end if;$add$;
begin
  if position('ap_payroll_store' in def) > 0 then return; end if;
  if position(anchor in def) = 0 then raise exception 'store_guard has changed: the place for the payroll rule was not found'; end if;
  execute replace(def, anchor, anchor || add);
end $m$;
