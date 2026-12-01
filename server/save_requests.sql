-- Three records that only HR / Admin could save, now saved with narrow rules:
--  ENC  (leave encashment): a person adds his own request, waiting for approval; he may cancel it.
--       The leave and salary changes are NOT opened: the app of Admin / HR makes them after the approval.
--  XIT  (exit interview): the reporting manager (or an Exit Interviewer) fills only his own pending part.
--  XPAY (expense payment): the Accounts role adds a payment for an approved advance or claim, once.
-- Applied to the live database on 2026-12-01. Safe to run again. No data is changed.
create or replace function app_private.request_save_check(c uuid, p_store text, p_key text, n jsonb) returns void
language plpgsql stable security definer set search_path = '' as $$
declare me text := app_private.my_num()::text; o jsonb; part text; changed int := 0; rec jsonb; lim numeric;
begin
  if me is null then raise exception 'This login is not active'; end if;
  select a.data into o from public.app_store a where a.client_id = c and a.store = p_store and a.key = p_key;
  if o is not null and o = n then return; end if;
  if p_key <> 'id:' || coalesce(n->>'id','') then raise exception 'Bad record key'; end if;
  if p_store = 'ENC' then
    if n->>'emp' is distinct from me then raise exception 'You can ask only for yourself'; end if;
    if o is null then
      if n->>'status' is distinct from 'Pending Approval' or coalesce(n->>'payMk','') <> '' or coalesce(n->>'apprBy','') <> '' then raise exception 'A new request must wait for approval'; end if;
      if coalesce((n->>'days')::numeric, 0) <= 0 or coalesce((n->>'amount')::numeric, -1) < 0 then raise exception 'The days or the amount are not valid'; end if;
    else
      if (o - 'wfi' - 'hist' - 'status') <> (n - 'wfi' - 'hist' - 'status') or o->>'status' <> 'Pending Approval'
         or n->>'status' not in ('Pending Approval','Cancelled') then raise exception 'This request cannot be changed'; end if;
    end if;
  elsif p_store = 'XIT' then
    if o is null then raise exception 'An exit interview is made by HR'; end if;
    if o->>'emp' = me or o->>'status' <> 'Pending' then raise exception 'Not allowed'; end if;
    if (o - 'parts' - 'status' - 'doneOn' - 'reason' - 'rehire') <> (n - 'parts' - 'status' - 'doneOn' - 'reason' - 'rehire') then raise exception 'Only your part can be filled'; end if;
    for part in select jsonb_object_keys(coalesce(n->'parts','{}'::jsonb) || coalesce(o->'parts','{}'::jsonb)) loop
      if (o->'parts'->part) is distinct from (n->'parts'->part) then
        changed := changed + 1;
        if o->'parts'->part->>'st' is distinct from 'Pending' or n->'parts'->part->>'st' is distinct from 'Done' or n->'parts'->part->>'by' is distinct from me then raise exception 'Only your waiting part can be filled'; end if;
        if not ((part = 'rm' and exists (select 1 from public.employees e join public.employees m on m.id = e.manager_id where e.client_id = c and e.num_id::text = o->>'emp' and m.num_id::text = me))
             or exists (select 1 from public.app_store a, jsonb_array_elements(coalesce(a.data->'maps','[]'::jsonb)) x where a.client_id = c and a.store = 'ROLES' and a.data->>'id' = 'ROL-007' and x->>'holder' = me)) then
          raise exception 'This part is not yours'; end if;
      end if;
    end loop;
    if changed = 0 then raise exception 'Nothing of yours is changed'; end if;
    if n->>'status' <> 'Pending' and exists (select 1 from jsonb_each(n->'parts') p where p.value->>'st' <> 'Done') then raise exception 'The interview is not complete'; end if;
    if n->>'status' not in ('Pending','Done') then raise exception 'Not allowed'; end if;
  elsif p_store = 'XPAY' then
    if o is not null then raise exception 'A payment record cannot be changed'; end if;
    if not app_private.is_accounts() or n->>'by' is distinct from me or n->>'emp' = me then raise exception 'Only Accounts can record a payment, not for himself'; end if;
    if n->>'kind' = 'Advance disbursement' then
      select a.data into rec from public.app_store a where a.client_id = c and a.store = 'XADV' and a.data->>'no' = n->>'ref' and a.data->>'emp' = n->>'emp' and a.data->>'status' in ('Approved - Awaiting Disbursement','Disbursed');
      if rec is null or (rec->>'amount')::numeric is distinct from (n->>'amount')::numeric then raise exception 'This payment does not match an approved advance'; end if;
    elsif n->>'kind' = 'Claim payment' then
      select a.data into rec from public.app_store a where a.client_id = c and a.store = 'XREP' and a.data->>'no' = n->>'ref' and a.data->>'emp' = n->>'emp' and a.data->>'status' in ('Approved - Awaiting Payment','Paid');
      if rec is null then raise exception 'This payment does not match an approved claim'; end if;
      select coalesce(sum((l->>'amount')::numeric), 0) into lim from jsonb_array_elements(coalesce(rec->'lines','[]'::jsonb)) l;
      if (n->>'amount')::numeric > lim or (n->>'amount')::numeric < 0 then raise exception 'The amount is more than the claim'; end if;
    else raise exception 'Not allowed';
    end if;
    if exists (select 1 from public.app_store a where a.client_id = c and a.store = 'XPAY' and a.data->>'ref' = n->>'ref' and a.data->>'kind' = n->>'kind') then raise exception 'This payment is already recorded'; end if;
  else raise exception 'Not allowed';
  end if;
end $$;
revoke all on function app_private.request_save_check(uuid, text, text, jsonb) from public, anon;
grant execute on function app_private.request_save_check(uuid, text, text, jsonb) to authenticated;
do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  es text := pg_get_functiondef('app_private.emp_store'::regproc);
  a1 text := 'if app_private.ap_mod_ok(new.store) then return new; end if;';
  add1 text := $add$

  if new.store in ('ENC','XIT','XPAY') then perform app_private.request_save_check(new.client_id, new.store, new.key, new.data); return new; end if;$add$;
begin
  if position('request_save_check' in def) = 0 then
    if position(a1 in def) = 0 then raise exception 'store_guard has changed: the place for the rule was not found'; end if;
    execute replace(def, a1, a1 || add1);
  end if;
  if position('''XPAY''' in es) = 0 then
    if position('''LEAVES'',' in es) = 0 then raise exception 'emp_store has changed'; end if;
    execute replace(es, '''LEAVES'',', '''LEAVES'',''ENC'',''XIT'',''XPAY'',');
  end if;
end $m$;
