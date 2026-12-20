-- Native tracking (app closed): device token, device push/cfg, block punch-in flag, admin status
alter table public.track_cfg add column if not exists block_punch boolean not null default false;

create table if not exists public.track_device(
  client_id uuid not null, employee_id uuid not null primary key,
  token_hash text not null, created_at timestamptz not null default now(),
  last_seen timestamptz, status jsonb not null default '{}'::jsonb);
alter table public.track_device enable row level security;   -- no policies: only security-definer functions touch it

-- shared config builder (was inside track_my_cfg)
create or replace function app_private.track_cfg_of(c uuid, e uuid, n int) returns jsonb
language plpgsql stable security definer set search_path='' as $f$
declare r record; s record; d date:=(now() at time zone 'Asia/Kolkata')::date; w jsonb; p jsonb; wins jsonb:='[]'::jsonb; src text:='company';
begin
  if c is null or e is null then return jsonb_build_object('on',false); end if;
  select * into r from public.track_cfg where client_id=c and employee_id=e;
  select * into s from public.track_settings where client_id=c;
  w:=app_private.track_shift_win(c,n,d); p:=app_private.track_shift_win(c,n,d-1);
  if w is not null then
    src:='shift';
    if not (w->>'wo')::boolean then
      if (w->>'e')::int>(w->>'s')::int then wins:=wins||jsonb_build_array(jsonb_build_object('from',(w->>'s')::int,'to',(w->>'e')::int));
      else wins:=wins||jsonb_build_array(jsonb_build_object('from',(w->>'s')::int,'to',1440)); end if;
    end if;
  else
    wins:=jsonb_build_array(jsonb_build_object('from',extract(hour from coalesce(s.shift_from,'09:00'::time))::int*60+extract(minute from coalesce(s.shift_from,'09:00'::time))::int,'to',extract(hour from coalesce(s.shift_to,'18:00'::time))::int*60+extract(minute from coalesce(s.shift_to,'18:00'::time))::int));
  end if;
  if p is not null and not (p->>'wo')::boolean and (p->>'e')::int<=(p->>'s')::int then wins:=wins||jsonb_build_array(jsonb_build_object('from',0,'to',(p->>'e')::int)); end if;
  return jsonb_build_object('on',coalesce(r.is_on,false),'mode',coalesce(r.mode,'shift'),
    'every_min',coalesce(s.every_min,2),'every_m',coalesce(s.every_m,50),
    'from',coalesce(s.shift_from,'09:00'::time),'to',coalesce(s.shift_to,'18:00'::time),'wins',wins,'src',src,
    'block',coalesce(r.block_punch,false) and coalesce(r.is_on,false));
end $f$;
revoke all on function app_private.track_cfg_of(uuid,uuid,int) from public, anon, authenticated;

create or replace function public.track_my_cfg() returns jsonb
language sql stable security definer set search_path='' as $f$
  select app_private.track_cfg_of(app_private.my_client(), app_private.my_employee(), app_private.my_num()) $f$;

-- the phone registers itself once; the secret is shown once, only its hash is stored
create or replace function public.track_device_register() returns text
language plpgsql security definer set search_path='' as $f$
declare c uuid:=app_private.my_client(); e uuid:=app_private.my_employee(); t text;
begin
  if c is null or e is null then raise exception 'No employee record'; end if;
  t:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
  insert into public.track_device(client_id,employee_id,token_hash) values(c,e,encode(sha256(convert_to(t,'UTF8')),'hex'))
  on conflict (employee_id) do update set token_hash=excluded.token_hash, created_at=now();
  return t;
end $f$;

create or replace function public.track_device_cfg(tok text, st jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $f$
declare d record; n int;
begin
  select * into d from public.track_device where token_hash=encode(sha256(convert_to(coalesce(tok,''),'UTF8')),'hex');
  if not found then return jsonb_build_object('on',false,'bad',true); end if;
  update public.track_device set last_seen=now(), status=coalesce(st,status) where employee_id=d.employee_id;
  select num_id into n from public.employees where id=d.employee_id;
  return app_private.track_cfg_of(d.client_id,d.employee_id,n);
end $f$;

create or replace function public.track_device_push(tok text, pts jsonb, st jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $f$
declare d record; n int:=0; on_ boolean;
begin
  select * into d from public.track_device where token_hash=encode(sha256(convert_to(coalesce(tok,''),'UTF8')),'hex');
  if not found then return jsonb_build_object('on',false,'bad',true); end if;
  select coalesce(is_on,false) into on_ from public.track_cfg where client_id=d.client_id and employee_id=d.employee_id;
  if coalesce(on_,false) and jsonb_typeof(pts)='array' then
    insert into public.track_points(client_id,employee_id,t,lat,lng,acc,steps)
    select d.client_id,d.employee_id,to_timestamp((x->>'t')::double precision/1000.0),(x->>'lat')::double precision,(x->>'lng')::double precision,
           nullif(x->>'acc','')::real, nullif(x->>'steps','')::int
    from jsonb_array_elements(pts) with ordinality as a(x,i)
    where i<=500 and (x->>'lat')::double precision between -90 and 90 and (x->>'lng')::double precision between -180 and 180
      and to_timestamp((x->>'t')::double precision/1000.0) between now()-interval '3 days' and now()+interval '5 minutes'
    on conflict (employee_id,t) do nothing;
    get diagnostics n=row_count;
  end if;
  return public.track_device_cfg(tok,st)||jsonb_build_object('saved',n);
end $f$;
grant execute on function public.track_device_cfg(text,jsonb), public.track_device_push(text,jsonb,jsonb) to anon, authenticated;
revoke execute on function public.track_device_register() from anon;

create or replace function public.track_set_block(emps uuid[], on_ boolean) returns integer
language plpgsql security definer set search_path='' as $f$
declare c uuid:=app_private.my_client(); n int;
begin
  if not app_private.track_is_admin() then raise exception 'Only Admin can change tracking'; end if;
  update public.track_cfg set block_punch=on_, updated_at=now() where client_id=c and employee_id=any(emps);
  get diagnostics n=row_count; return n;
end $f$;

create or replace function public.track_admin_get() returns jsonb
language plpgsql stable security definer set search_path='' as $f$
declare c uuid:=app_private.my_client();
begin
  if not app_private.track_is_admin() then raise exception 'Only Admin can open tracking setup'; end if;
  return jsonb_build_object(
   'cfg',coalesce((select jsonb_agg(jsonb_build_object('emp',g.employee_id,'on',g.is_on,'mode',g.mode,'block',g.block_punch,
        'last',(select max(t) from public.track_points p where p.employee_id=g.employee_id and p.t>now()-interval '2 days'),
        'seen',dv.last_seen,'status',coalesce(dv.status,'{}'::jsonb),'dev',dv.employee_id is not null))
      from public.track_cfg g left join public.track_device dv on dv.employee_id=g.employee_id where g.client_id=c),'[]'::jsonb),
   'viewers','[]'::jsonb,
   'settings',coalesce((select to_jsonb(s)-'client_id' from public.track_settings s where client_id=c),'{"every_min":2,"every_m":50,"stop_min":10,"keep_days":90,"shift_from":"09:00:00","shift_to":"18:00:00"}'::jsonb));
end $f$;
revoke all on public.track_device from anon, authenticated;
