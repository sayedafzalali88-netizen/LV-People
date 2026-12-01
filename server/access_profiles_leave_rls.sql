-- Access profiles, Leave: a person who holds a profile with the leave action "approve" may approve or reject
-- the pending leave and restricted holiday requests (stores LEAVES and RH) of the people the profile covers,
-- even when that person is not the reporting manager of the requester.
-- Unlike the training and payroll rules this one looks at the scope of the profile: the requester must be
-- in the branch / division / department / team / chosen branches or divisions of the profile (or of the person's extra grant).
-- Only the status can change, as before: the other checks of the guard still run. Safe to run again. No data is changed.
create or replace function app_private.ap_scope_ok(p_page text, p_sp text, p_subj int) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  c uuid := app_private.my_client();
  my_emp uuid := app_private.my_employee();
  me int := app_private.my_num();
  mine record; subj record; r record; it jsonb; sc text;
  today text := to_char((now() at time zone 'Asia/Kolkata')::date, 'YYYY-MM-DD');
begin
  if c is null or my_emp is null or me is null or p_subj is null then return false; end if;
  select e.branch_id, e.division_id, e.department_id, d.num_id as dn into mine
    from public.employees e left join public.designations d on d.id = e.designation_id where e.id = my_emp;
  select e.id, e.branch_id, e.division_id, e.department_id, b.num_id as bn, v.num_id as vn into subj
    from public.employees e left join public.branches b on b.id = e.branch_id left join public.divisions v on v.id = e.division_id
   where e.client_id = c and e.num_id = p_subj;
  if subj.id is null then return false; end if;
  for r in
    select p.data as pd, q.ov from (
      select x::int as pid, null::text as ov from (
        select jsonb_array_elements_text(a.data->'profiles') as x from public.app_store a
         where a.client_id = c and a.store = 'SRC.adesg' and mine.dn is not null and (a.data->>'desig')::int = mine.dn) s
      union all
      select (a.data->>'prof')::int, nullif(a.data->>'scope', '') from public.app_store a
       where a.client_id = c and a.store = 'SRC.aper' and (a.data->>'emp')::int = me
         and (coalesce(a.data->>'till', '') = '' or a.data->>'till' >= today)
         and (coalesce(a.data->>'from', '') = '' or a.data->>'from' <= today)
    ) q join public.app_store p on p.client_id = c and p.store = 'SRC.aprof' and (p.data->>'id')::int = q.pid
                                and coalesce(p.data->>'on', 'true') <> 'false'
  loop
    for it in select e.value from jsonb_array_elements(coalesce(r.pd->'items', '[]'::jsonb)) e loop
      if it->>'page' = p_page and (it->'sp') ? p_sp then
        sc := coalesce(r.ov, it->>'scope', 'self');
        if sc = 'all' then return true; end if;
        if sc = 'self' and subj.id = my_emp then return true; end if;
        if sc = 'branch' and mine.branch_id is not null and subj.branch_id = mine.branch_id then return true; end if;
        if sc = 'division' and mine.division_id is not null and subj.division_id = mine.division_id then return true; end if;
        if sc = 'dept' and mine.department_id is not null and subj.department_id = mine.department_id then return true; end if;
        if sc = 'pick' and ((subj.bn is not null and (it->'pick'->'branches') @> to_jsonb(subj.bn))
                         or (subj.vn is not null and (it->'pick'->'divisions') @> to_jsonb(subj.vn))) then return true; end if;
        if sc = 'team' and subj.id <> my_emp and exists (
             with recursive t as (
               select e.id from public.employees e where e.client_id = c and (e.manager_id = my_emp or e.functional_manager_id = my_emp)
               union
               select e.id from public.employees e join t on (e.manager_id = t.id or e.functional_manager_id = t.id) where e.client_id = c)
             select 1 from t where t.id = subj.id) then return true; end if;
      end if;
    end loop;
  end loop;
  return false;
end $$;
revoke all on function app_private.ap_scope_ok(text, text, int) from public, anon;
grant execute on function app_private.ap_scope_ok(text, text, int) to authenticated;

-- the guard: one more way to approve a pending leave or restricted holiday request (the rest of the guard is not touched)
do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  anchor text := 'if mgr and not mine and st_old = any(pend) and st_new = any(mgrok) then return new; end if;';
  add text := $add$

  if not mine and new.store in ('LEAVES','RH') and st_old = any(pend) and st_new = any(mgrok)
     and app_private.ap_scope_ok('leave', 'approve', who) then return new; end if;$add$;
begin
  if position('ap_scope_ok' in def) > 0 then return; end if;
  if position(anchor in def) = 0 then raise exception 'store_guard has changed: the place for the leave rule was not found'; end if;
  execute replace(def, anchor, anchor || add);
end $m$;
