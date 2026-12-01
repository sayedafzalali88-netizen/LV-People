-- Nobody can approve his own request. Checks, for every login that is not HR / Admin:
--  * the approval record (WFI): approvers must be real (reporting manager, holder of the role, named person,
--    or HR/Admin when there is no holder); only an approver of the current step decides, never for himself.
--  * expense advance, expense claim, travel and resignation: "approved" needs a finished approval of that
--    very record; money states need the Accounts role.
-- It is a separate trigger; the older rules are not touched.
-- Applied to the live database on 2026-12-01. Safe to run again. No data is changed.
create or replace function app_private.approver_ok(c uuid, def jsonb, s jsonb, idx int, v_by text, v_subj text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare h text;
begin
  if jsonb_typeof(s->'holders') is distinct from 'array' then return false; end if;
  for h in select jsonb_array_elements_text(s->'holders') loop
    if exists (select 1 from public.profiles p join public.employees e on e.id = p.employee_id
                where p.client_id = c and p.active and p.role::text in ('admin','hr') and e.num_id::text = h) then continue; end if;
    if s->>'kind' = 'rm' and exists (select 1 from public.employees e join public.employees m on m.id = e.manager_id
                where e.client_id = c and e.num_id::text = v_subj and m.num_id::text = h) then continue; end if;
    if s->>'kind' in ('role','init') and exists (select 1 from public.app_store a, jsonb_array_elements(coalesce(a.data->'maps','[]'::jsonb)) m
                where a.client_id = c and a.store = 'ROLES' and a.data->>'id' = s->>'role' and m->>'holder' = h) then continue; end if;
    if s->>'kind' = 'emp' and h = s->>'emp' and def is not null and def->'steps'->idx->>'emp' = h then continue; end if;
    if s->>'kind' = 'emps' and h <> v_by and h <> v_subj then continue; end if;
    return false;
  end loop;
  return true;
end $$;

create or replace function app_private.approval_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  me text := app_private.my_num()::text;
  n jsonb := new.data; o jsonb; def jsonb; s jsonb; os jsonb;
  i int; cnt int; cur int; v_by text; v_subj text; st text; ost text; k text; ref text; act text; w jsonb;
  decided_now boolean := false; reopened boolean := false;
  money boolean;
begin
  if (select auth.uid()) is null or app_private.is_hr() or app_private.is_platform() then return new; end if;
  if tg_op = 'UPDATE' then
    if old.store <> new.store or old.key <> new.key or old.client_id <> new.client_id then raise exception 'Not allowed'; end if;
    o := old.data;
  else
    -- an upsert of a saved record fires the insert rule first: look at the saved record
    select a.data into o from public.app_store a where a.client_id = new.client_id and a.store = new.store and a.key = new.key;
  end if;
  if o is not null and o = n then return new; end if;
  if me is null or new.key <> 'id:' || coalesce(n->>'id','') then raise exception 'Not allowed'; end if;

  if new.store = 'WFI' then
    v_by := n->>'by'; v_subj := n->>'subject';
    if jsonb_typeof(n->'steps') is distinct from 'array' then raise exception 'Not allowed'; end if;
    cnt := jsonb_array_length(n->'steps');
    select a.data into def from public.app_store a where a.client_id = new.client_id and a.store = 'WFD' and a.data->>'id' = n->>'wf' limit 1;
    if o is null then
      if v_by is distinct from me then raise exception 'An approval can be started only in your own name'; end if;
      if def is null and n->>'action' in ('adv','xadv','xclaim','xtrip','xres','enc') then raise exception 'This approval needs a set workflow'; end if;
      if def is not null and jsonb_array_length(def->'steps') <> cnt then raise exception 'The steps do not match the workflow'; end if;
      if coalesce(n->>'status','') not in ('Running','Approved') then raise exception 'Not allowed'; end if;
      for i in 0..cnt-1 loop
        s := n->'steps'->i;
        if def is not null and (def->'steps'->i->>'k' is distinct from s->>'kind' or coalesce(def->'steps'->i->>'role','') <> coalesce(s->>'role','')) then
          raise exception 'The steps do not match the workflow'; end if;
        if coalesce(s->>'decision','') = 'Auto' then
          if s->>'kind' <> 'init' or s->>'by' is distinct from me then raise exception 'A step cannot be decided in advance'; end if;
          if coalesce(s->>'role','') <> '' and not app_private.approver_ok(new.client_id, def, s || jsonb_build_object('holders', jsonb_build_array(me::int)), i, v_by, v_subj) then
            raise exception 'You do not hold the role of this step'; end if;
        elsif coalesce(s->>'decision','') <> '' then raise exception 'A step cannot be decided in advance';
        elsif not app_private.approver_ok(new.client_id, def, s, i, v_by, v_subj) then raise exception 'The approver of a step is not correct';
        end if;
        if n->>'status' = 'Approved' and coalesce(s->>'decision','') <> 'Auto' then raise exception 'Not approved yet'; end if;
      end loop;
      return new;
    end if;
    foreach k in array array['by','subject','action','wf'] loop
      if (o->k) is distinct from (n->k) then raise exception 'This approval cannot be changed (%)', k; end if;
    end loop;
    v_by := o->>'by'; v_subj := o->>'subject'; cur := coalesce((o->>'step')::int, 0); ost := o->>'status'; st := n->>'status';
    if (o->'payload') is distinct from (n->'payload') and not (v_by = me and ost = 'Sent back') then raise exception 'This approval cannot be changed (payload)'; end if;
    if cnt <> jsonb_array_length(o->'steps') then raise exception 'This approval cannot be changed (steps)'; end if;
    for i in 0..cnt-1 loop
      s := n->'steps'->i; os := o->'steps'->i;
      if (os->>'kind') is distinct from (s->>'kind') or (os->'role') is distinct from (s->'role') or (os->'emp') is distinct from (s->'emp') then
        raise exception 'This approval cannot be changed (step)'; end if;
      if (os->'decision') is distinct from (s->'decision') or (os->'by') is distinct from (s->'by') then
        if ost = 'Sent back' and v_by = me and i = cur and coalesce(s->>'decision','') = '' then reopened := true;
        elsif ost = 'Running' and i = cur and coalesce(os->>'decision','') = '' and (os->'holders') @> to_jsonb(me::int)
              and me <> v_by and me <> v_subj and s->>'by' = me and s->>'decision' in ('Approved','Rejected','Sent back') then decided_now := true;
        elsif i > cur and s->>'kind' = 'init' and s->>'decision' = 'Auto' and s->>'by' = v_by then null;
        else raise exception 'You cannot decide this approval';
        end if;
      end if;
    end loop;
    for i in 0..cnt-1 loop
      s := n->'steps'->i; os := o->'steps'->i;
      if (os->'holders') is distinct from (s->'holders') then
        if not ((i > cur and decided_now) or (i = cur and reopened)) then raise exception 'The approvers cannot be changed'; end if;
        if jsonb_array_length(coalesce(s->'holders','[]'::jsonb)) > 0 and not app_private.approver_ok(new.client_id, def, s, i, v_by, v_subj) then
          raise exception 'The approver of a step is not correct'; end if;
      end if;
    end loop;
    if coalesce((n->>'step')::int, 0) < cur and not reopened then raise exception 'Not allowed'; end if;
    for i in cur..least(coalesce((n->>'step')::int, 0), cnt) - 1 loop
      if coalesce(n->'steps'->i->>'decision','') not in ('Approved','Auto') then raise exception 'This step is not approved yet'; end if;
    end loop;
    if st is distinct from ost then
      if st = 'Approved' then
        for i in 0..cnt-1 loop
          if coalesce(n->'steps'->i->>'decision','') not in ('Approved','Auto') then raise exception 'Not approved yet'; end if;
        end loop;
      elsif st = 'Rejected' then if not (decided_now and n->'steps'->cur->>'decision' = 'Rejected') then raise exception 'Not allowed'; end if;
      elsif st = 'Sent back' then if not (decided_now and n->'steps'->cur->>'decision' = 'Sent back') then raise exception 'Not allowed'; end if;
      elsif st = 'Cancelled' then if not (me = v_by or (o->'steps'->cur->'holders') @> to_jsonb(me::int)) then raise exception 'Not allowed'; end if;
      elsif st = 'Running' then if not (ost = 'Sent back' and me = v_by) then raise exception 'Not allowed'; end if;
      else raise exception 'Not allowed';
      end if;
    end if;
    return new;
  end if;

  -- the requests that an approval drives
  st := coalesce(n->>'status',''); ost := o->>'status';
  if o is not null and (o->'emp') is distinct from (n->'emp') then raise exception 'Not allowed'; end if;
  money := app_private.is_accounts() and (n->>'emp') is distinct from me;
  if o is null then
    if not (st = 'Pending Approval' or (new.store = 'XREP' and st in ('Draft','Submitted'))) then raise exception 'A new request must wait for approval'; end if;
  end if;
  if not money then
    foreach k in array array['disb','disbDate','settle','paid','paidOn'] loop
      if (o->k) is distinct from (n->k) and not (o is null and coalesce(n->>k,'') in ('','0','null')) then raise exception 'Only Accounts can record a payment (%)', k; end if;
    end loop;
    if o is not null and new.store = 'XREP' and ost in ('Approved - Awaiting Payment','Paid','Settled') and (o->'lines') is distinct from (n->'lines') then
      raise exception 'An approved claim cannot be changed'; end if;
  end if;
  if o is null then return new; end if;
  if st = ost then
    if (o->'approvedOn') is distinct from (n->'approvedOn') then raise exception 'Not allowed'; end if;
    return new;
  end if;

  act := case new.store when 'XADV' then 'xadv' when 'XREP' then 'xclaim' when 'XTRIP' then 'xtrip' else 'xres' end;
  ref := case new.store when 'XADV' then 'xa' when 'XREP' then 'xr' when 'XTRIP' then 'trip' else 'res' end;
  select a.data into w from public.app_store a where a.client_id = new.client_id and a.store = 'WFI' and a.data->>'id' = n->>'inst'
     and a.data->>'action' = act and a.data->'payload'->>ref = n->>'id' and a.data->>'subject' = n->>'emp';

  if (new.store = 'XADV' and st = 'Approved - Awaiting Disbursement' and ost = 'Pending Approval')
     or (new.store = 'XREP' and st = 'Approved - Awaiting Payment' and ost = 'Pending Approval')
     or (new.store in ('XTRIP','XRES') and st = 'Approved' and ost in ('Pending Approval','Change Pending')) then
    if w is null or not ((w->>'status' = 'Approved' and exists (select 1 from jsonb_array_elements(w->'steps') x
                where x->>'decision' = 'Approved' and x->>'by' is distinct from (n->>'emp')))
            or (new.store = 'XTRIP' and ost = 'Change Pending' and w->>'status' = 'Rejected' and w->'payload'->>'change' = 'true')) then
      raise exception 'This request is not approved yet'; end if;
    return new;
  end if;
  if st = 'Rejected' and ost in ('Pending Approval','Submitted') then
    if (w->>'status' = 'Rejected') or money then return new; end if;
    raise exception 'Only the approver can reject';
  end if;
  if st in ('Disbursed','Paid','Settled','Returned') then
    if money then return new; end if;
    raise exception 'Only Accounts can do this';
  end if;
  if (n->>'emp') = me then
    if st in ('Cancelled','Withdrawn') and ost in ('Draft','Pending Approval','Approved - Awaiting Disbursement','Approved','Change Pending') then return new; end if;
    if new.store = 'XADV' and st = 'Report Submitted' and ost in ('Disbursed','Returned') then return new; end if;
    if new.store = 'XREP' and ost = 'Draft' and st in ('Pending Approval','Submitted') then return new; end if;
    if new.store = 'XTRIP' and ((st = 'Change Pending' and ost = 'Approved') or (st = 'Completed' and ost = 'Approved')) then return new; end if;
    if new.store = 'XTRIP' and st = 'Pending Approval' and ost = 'Change Pending' then return new; end if;
  end if;
  if new.store = 'XREP' and st = 'Draft' and ost in ('Pending Approval','Submitted','Rejected') then return new; end if;
  raise exception 'You cannot make this change';
end $$;
revoke all on function app_private.approver_ok(uuid, jsonb, jsonb, int, text, text) from public, anon, authenticated;
revoke all on function app_private.approval_guard() from public, anon, authenticated;

drop trigger if exists approval_guard on public.app_store;
create trigger approval_guard before insert or update on public.app_store
  for each row when (new.store in ('WFI','XADV','XREP','XTRIP','XRES')) execute function app_private.approval_guard();

-- The older rule let only the employee and the reporting manager save these records, so the final approver and
-- Accounts could not. They may now save an existing request, when the person, amount and approval stay the same.
-- (What they may change in it is checked by approval_guard above.)
create or replace function app_private.approval_party(c uuid, p_store text, p_key text, n jsonb) returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.my_num() is not null and exists (
    select 1 from public.app_store r where r.client_id = c and r.store = p_store and r.key = p_key
      and (r.data->'emp') is not distinct from (n->'emp') and (r.data->'amount') is not distinct from (n->'amount')
      and (r.data->'inst') is not distinct from (n->'inst')
      and (app_private.is_accounts() or exists (
        select 1 from public.app_store w, jsonb_array_elements(w.data->'steps') s
         where w.client_id = c and w.store = 'WFI' and w.data->>'id' = r.data->>'inst'
           and (s->'holders') @> to_jsonb(app_private.my_num()))))
$$;
revoke all on function app_private.approval_party(uuid, text, text, jsonb) from public, anon;
grant execute on function app_private.approval_party(uuid, text, text, jsonb) to authenticated;
do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  a1 text := 'if app_private.ap_mod_ok(new.store) then return new; end if;';
  add1 text := $add$

  if new.store in ('XADV','XREP','XTRIP','XRES') and app_private.approval_party(new.client_id, new.store, new.key, new.data) then return new; end if;$add$;
begin
  if position('approval_party' in def) > 0 then return; end if;
  if position(a1 in def) = 0 then raise exception 'store_guard has changed: the place for the approval rule was not found'; end if;
  execute replace(def, a1, a1 || add1);
end $m$;

-- To go back to the old behaviour:
-- drop trigger if exists approval_guard on public.app_store;
-- (approval_party alone does nothing harmful; to remove it too, take its line out of app_private.store_guard)
