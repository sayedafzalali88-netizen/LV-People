-- Access profiles (Settings > Access Profiles): a person who holds a profile with a training special action
-- (create / assign / review / check) may write the matching training records, whatever the login role is.
-- The profiles are read from app_store: SRC.aprof (the profiles), SRC.adesg (profiles given by designation),
-- SRC.aper (extra profiles given to a person, with from / till dates).
-- This is a store-level rule: it does not look at the branch / division scope of the profile (the screens do).
-- The answers of an employee in a test result can still not be changed by the person who checks them.
-- Safe to run again. No data is changed.
create or replace function app_private.ap_can(p_page text, p_sp text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  c uuid := app_private.my_client();
  me int := app_private.my_num();
  dn int;
  ids int[];
  today text := to_char((now() at time zone 'Asia/Kolkata')::date, 'YYYY-MM-DD');
begin
  if c is null or me is null or p_page is null or p_sp is null then return false; end if;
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
                    where it->>'page' = p_page and (it->'sp') ? p_sp));
end $$;
revoke all on function app_private.ap_can(text, text) from public, anon;
grant execute on function app_private.ap_can(text, text) to authenticated;

-- the training rule gets one extra early exit; everything after it stays as it was
do $m$
declare
  def text := pg_get_functiondef('app_private.training_ok'::regproc);
  anchor text := 'select a.data into o from public.app_store a where a.client_id = c and a.store = p_store and a.key = p_key;';
  add text := $add$

  if app_private.ap_can('training', case p_store when 'SRC.tsess' then 'create' when 'SRC.tatt' then 'create' when 'QB' then 'create'
       when 'SRC.ojt' then 'assign' when 'SRC.trtpl' then 'review' when 'SRC.trev' then 'review' when 'SRC.ttest' then 'check' end) then
    if p_store <> 'SRC.ttest' or (o is not null and (o->'ans') is not distinct from (n->'ans')) then return true; end if;
  end if;$add$;
begin
  if position('app_private.ap_can' in def) > 0 then return; end if;
  if position(anchor in def) = 0 then raise exception 'training_ok has changed: the place for the profile rule was not found'; end if;
  execute replace(def, anchor, anchor || add);
end $m$;
