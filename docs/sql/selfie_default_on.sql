-- Selfie default On for everyone; Admin and HR can turn it Off per employee (reason, who, when are saved).
-- Punch location: the branch point is no longer a fallback; every employee asks for approval on the first punch-in.
alter table public.punch_cfg add column if not exists off_reason text, add column if not exists off_by uuid, add column if not exists off_at timestamptz;

create or replace function public.punch_my_cfg() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare e uuid:=app_private.my_employee();
begin
  if e is null then return jsonb_build_object('selfie',false); end if;
  return jsonb_build_object('emp',e,'selfie',coalesce((select selfie from public.punch_cfg where employee_id=e),true),'branch',null);
end $$;

create or replace function public.punch_cfg_get() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c uuid:=app_private.my_client();
begin
  if coalesce(app_private.my_role(),'') not in ('admin','hr') then raise exception 'Only Admin or HR'; end if;
  return jsonb_build_object('cfg',coalesce((select jsonb_agg(jsonb_build_object('emp',employee_id,'selfie',selfie,'reason',off_reason,'by',off_by,'at',off_at)) from public.punch_cfg where client_id=c),'[]'::jsonb),'branches','[]'::jsonb);
end $$;

drop function if exists public.punch_cfg_set(uuid[],boolean);
create or replace function public.punch_cfg_set(emps uuid[], selfie_ boolean, reason_ text default null) returns int language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); n int;
begin
  if coalesce(app_private.my_role(),'') not in ('admin','hr') then raise exception 'Only Admin or HR'; end if;
  if not selfie_ and length(btrim(coalesce(reason_,'')))<3 then raise exception 'Write a short reason for turning selfie Off'; end if;
  insert into public.punch_cfg(client_id,employee_id,selfie,off_reason,off_by,off_at)
  select c,e.id,selfie_,case when selfie_ then null else btrim(reason_) end,case when selfie_ then null else app_private.my_employee() end,case when selfie_ then null else now() end
  from public.employees e where e.client_id=c and e.id=any(emps)
  on conflict (employee_id) do update set selfie=excluded.selfie,off_reason=excluded.off_reason,off_by=excluded.off_by,off_at=excluded.off_at;
  get diagnostics n=row_count; return n;
end $$;
revoke all on function public.punch_cfg_set(uuid[],boolean,text) from public, anon;
grant execute on function public.punch_cfg_set(uuid[],boolean,text) to authenticated;

-- punch_geo: selfie default On, no branch-point fallback
do $m$ declare d text; n text; begin
  d:=pg_get_functiondef('public.punch_geo(timestamp with time zone,double precision,double precision,real,text,text,boolean)'::regprocedure);
  n:=replace(d,'from public.punch_cfg where employee_id=emp),false)','from public.punch_cfg where employee_id=emp),true)');
  n:=replace(n,E'        union all\n        select b.name,b.lat,b.lng,b.radius_m where not anyappr\n','');
  if n=d or n like '%where not anyappr%' then raise exception 'punch_geo patch did not apply'; end if;
  execute n;
end $m$;

-- no automatic "Branch point" request for a new employee
drop trigger if exists punch_loc_new_t on public.employees;
