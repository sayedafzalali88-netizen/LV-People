-- 1) Client ids in the ERP are big numbers (e.g. 1000000007405): portal_users.cl / sites and portal_requests.cl / site must be bigint,
--    else a portal login can not be made for these clients ("integer out of range").
-- 2) portal_att_approve: the Client Admin approves a month's site attendance after the field officer's final submit.
do $$
declare r record; d text; defs text[] := '{}';
begin
  for r in select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where (n.nspname,p.proname) in (('public','portal_users_list'),('public','portal_user_add'),('public','portal_user_set'),('public','portal_request_add'),
                                     ('app_private','portal_cli'),('app_private','portal_fo'),('app_private','portal_can'))
  loop
    d := pg_get_functiondef(r.oid);
    d := replace(replace(replace(replace(d,'p_cl integer','p_cl bigint'),'p_site integer','p_site bigint'),'p_sites integer[]','p_sites bigint[]'),'sites integer[]','sites bigint[]');
    defs := defs || d;
    execute 'drop function ' || r.oid::regprocedure::text;
  end loop;
  alter table public.portal_users alter column cl type bigint, alter column sites type bigint[];
  alter table public.portal_requests alter column cl type bigint, alter column site type bigint;
  -- the helpers first, then the functions that use them
  foreach d in array defs loop if d like '%FUNCTION app_private.%' and d not like '%FUNCTION app_private.portal_can%' then execute d; end if; end loop;
  foreach d in array defs loop if d like '%FUNCTION app_private.portal_can%' then execute d; end if; end loop;
  foreach d in array defs loop if d like '%FUNCTION public.%' then execute d; end if; end loop;
  -- store_guard: the client portal may set only the "cap" (approval) of a CLMON row, and only through portal_att_approve
  d := pg_get_functiondef('app_private.store_guard'::regproc);
  d := replace(d, E'  if tg_op = ''DELETE'' then raise exception ''Not allowed''; end if;\n',
    E'  if tg_op = ''DELETE'' then raise exception ''Not allowed''; end if;\n  -- the client portal approves a submitted month: only the "cap" field of CLMON, only through portal_att_approve\n  if tg_op = ''UPDATE'' and new.store = ''CLMON'' and current_setting(''app.portal_cap'', true) = ''1'' and (old.data - ''cap'') = (new.data - ''cap'') and coalesce(old.data->''cap'',''null''::jsonb) = ''null''::jsonb then return new; end if;\n');
  if d not like '%app.portal_cap%' then raise exception 'store_guard patch did not apply'; end if;
  execute d;
end $$;
revoke all on function public.portal_users_list(bigint), public.portal_user_add(bigint,text,text,text,text,bigint[],boolean,text),
  public.portal_user_set(uuid,text,text,bigint[],boolean,boolean), public.portal_request_add(bigint,text,text) from public, anon;
grant execute on function public.portal_users_list(bigint), public.portal_user_add(bigint,text,text,text,text,bigint[],boolean,text),
  public.portal_user_set(uuid,text,text,bigint[],boolean,boolean), public.portal_request_add(bigint,text,text) to authenticated;
revoke all on function app_private.portal_cli(uuid,bigint), app_private.portal_fo(bigint,bigint), app_private.portal_can(bigint) from public, anon;

create or replace function public.portal_att_approve(p_mk text, p_sum jsonb)
 returns boolean language plpgsql security definer set search_path to ''
as $function$
declare me public.portal_users; n int;
begin
  me := app_private.portal_me();
  if me.user_id is null then raise exception 'Not allowed'; end if;
  if me.role <> 'admin' then raise exception 'Only the Client Admin can approve the attendance'; end if;
  if coalesce(p_mk,'') !~ '^\d{4}-\d{2}$' then raise exception 'Choose the month'; end if;
  if p_sum is null or jsonb_typeof(p_sum) <> 'object' or length(p_sum::text) > 60000 then raise exception 'The summary is missing'; end if;
  perform set_config('app.portal_cap', '1', true);
  update public.app_store set data = data || jsonb_build_object('cap', jsonb_build_object(
      'by', me.name, 'uid', me.user_id, 'at', to_char(now() at time zone 'Asia/Kolkata','YYYY-MM-DD"T"HH24:MI'), 'sum', p_sum))
   where client_id = me.client_id and store = 'CLMON' and (data->>'cl') = me.cl::text and data->>'mk' = p_mk
     and data->>'st' = 'sub' and coalesce(data->'cap','null'::jsonb) = 'null'::jsonb;
  get diagnostics n = row_count;
  perform set_config('app.portal_cap', '', true);
  if n = 0 then raise exception 'This month is not waiting for your approval'; end if;
  return true;
end $function$;
revoke all on function public.portal_att_approve(text,jsonb) from public, anon;
grant execute on function public.portal_att_approve(text,jsonb) to authenticated;
