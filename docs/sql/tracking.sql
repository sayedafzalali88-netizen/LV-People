-- Employee tracking (GPS): tables are closed (no direct access); everything goes through checked functions.
create table if not exists public.track_settings(
  client_id uuid primary key, every_min int not null default 2, every_m int not null default 50,
  stop_min int not null default 10, keep_days int not null default 90, shift_from time not null default '09:00', shift_to time not null default '18:00');
create table if not exists public.track_cfg(
  client_id uuid not null, employee_id uuid not null references public.employees(id) on delete cascade,
  is_on boolean not null default false, mode text not null default 'shift' check (mode in ('shift','24h')),
  updated_at timestamptz not null default now(), primary key(client_id,employee_id));
create table if not exists public.track_viewers(client_id uuid not null, user_id uuid not null, primary key(client_id,user_id));
create table if not exists public.track_points(
  id bigserial primary key, client_id uuid not null, employee_id uuid not null references public.employees(id) on delete cascade,
  t timestamptz not null, lat double precision not null, lng double precision not null, acc real, steps int,
  unique(employee_id,t));
create index if not exists track_points_emp_t on public.track_points(employee_id,t);
create table if not exists public.track_views(id bigserial primary key, client_id uuid not null, viewer uuid not null, employee_id uuid not null, kind text not null, at timestamptz not null default now());
alter table public.track_settings enable row level security;
alter table public.track_cfg enable row level security;
alter table public.track_viewers enable row level security;
alter table public.track_points enable row level security;
alter table public.track_views enable row level security;
revoke all on public.track_settings,public.track_cfg,public.track_viewers,public.track_points,public.track_views from anon,authenticated;

create or replace function app_private.track_is_admin() returns boolean language sql stable security definer set search_path='' as
$$ select coalesce(app_private.my_role()='admin',false) $$;
create or replace function app_private.track_can_view() returns boolean language sql stable security definer set search_path='' as
$$ select app_private.track_is_admin() or exists(select 1 from public.track_viewers v where v.user_id=(select auth.uid()) and v.client_id=app_private.my_client()) $$;

-- the employee's own phone asks: should I record?
create or replace function public.track_my_cfg() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); e uuid:=app_private.my_employee(); r record; s record;
begin
  if c is null or e is null then return jsonb_build_object('on',false); end if;
  select * into r from public.track_cfg where client_id=c and employee_id=e;
  select * into s from public.track_settings where client_id=c;
  return jsonb_build_object('on',coalesce(r.is_on,false),'mode',coalesce(r.mode,'shift'),
    'every_min',coalesce(s.every_min,2),'every_m',coalesce(s.every_m,50),
    'from',coalesce(s.shift_from,'09:00'::time),'to',coalesce(s.shift_to,'18:00'::time));
end $$;

-- the phone sends saved points (own points only, only while tracking is On)
create or replace function public.track_push(pts jsonb) returns int language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); e uuid:=app_private.my_employee(); n int:=0; keep int;
begin
  if c is null or e is null or jsonb_typeof(pts)<>'array' then return 0; end if;
  if not coalesce((select is_on from public.track_cfg where client_id=c and employee_id=e),false) then return 0; end if;
  insert into public.track_points(client_id,employee_id,t,lat,lng,acc,steps)
  select c,e,to_timestamp((x->>'t')::double precision/1000.0),(x->>'lat')::double precision,(x->>'lng')::double precision,
         nullif(x->>'acc','')::real, nullif(x->>'steps','')::int
  from jsonb_array_elements(pts) with ordinality as a(x,i)
  where i<=500 and (x->>'lat')::double precision between -90 and 90 and (x->>'lng')::double precision between -180 and 180
    and to_timestamp((x->>'t')::double precision/1000.0) between now()-interval '3 days' and now()+interval '5 minutes'
  on conflict (employee_id,t) do nothing;
  get diagnostics n=row_count;
  if random()<0.02 then
    select keep_days into keep from public.track_settings where client_id=c;
    delete from public.track_points where client_id=c and t<now()-make_interval(days=>coalesce(keep,90));
  end if;
  return n;
end $$;

-- Admin: who is tracked, settings, who may see
create or replace function public.track_admin_get() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c uuid:=app_private.my_client();
begin
  if not app_private.track_is_admin() then raise exception 'Only Admin can open tracking setup'; end if;
  return jsonb_build_object(
   'cfg',coalesce((select jsonb_agg(jsonb_build_object('emp',employee_id,'on',is_on,'mode',mode)) from public.track_cfg where client_id=c),'[]'::jsonb),
   'viewers',coalesce((select jsonb_agg(user_id) from public.track_viewers where client_id=c),'[]'::jsonb),
   'settings',coalesce((select to_jsonb(s)-'client_id' from public.track_settings s where client_id=c),'{"every_min":2,"every_m":50,"stop_min":10,"keep_days":90,"shift_from":"09:00:00","shift_to":"18:00:00"}'::jsonb));
end $$;
create or replace function public.track_set(emps uuid[], on_ boolean, mode_ text default 'shift') returns int language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); n int;
begin
  if not app_private.track_is_admin() then raise exception 'Only Admin can change tracking'; end if;
  if mode_ not in ('shift','24h') then raise exception 'Bad mode'; end if;
  insert into public.track_cfg(client_id,employee_id,is_on,mode)
  select c,e.id,on_,mode_ from public.employees e where e.client_id=c and e.id=any(emps)
  on conflict (client_id,employee_id) do update set is_on=excluded.is_on, mode=excluded.mode, updated_at=now();
  get diagnostics n=row_count; return n;
end $$;
create or replace function public.track_set_settings(every_min_ int, every_m_ int, stop_min_ int, keep_days_ int, from_ time, to_ time) returns void language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client();
begin
  if not app_private.track_is_admin() then raise exception 'Only Admin can change tracking'; end if;
  insert into public.track_settings(client_id,every_min,every_m,stop_min,keep_days,shift_from,shift_to)
  values(c,greatest(1,least(every_min_,30)),greatest(10,least(every_m_,500)),greatest(5,least(stop_min_,120)),greatest(7,least(keep_days_,365)),from_,to_)
  on conflict (client_id) do update set every_min=excluded.every_min,every_m=excluded.every_m,stop_min=excluded.stop_min,keep_days=excluded.keep_days,shift_from=excluded.shift_from,shift_to=excluded.shift_to;
end $$;
create or replace function public.track_set_viewers(users uuid[]) returns void language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client();
begin
  if not app_private.track_is_admin() then raise exception 'Only Admin can change tracking'; end if;
  delete from public.track_viewers where client_id=c;
  insert into public.track_viewers(client_id,user_id) select c,p.user_id from public.profiles p where p.client_id=c and p.user_id=any(users);
end $$;

-- people allowed to look
create or replace function public.track_live() returns jsonb language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client();
begin
  if not app_private.track_can_view() then raise exception 'No access to tracking'; end if;
  insert into public.track_views(client_id,viewer,employee_id,kind) select c,(select auth.uid()),'00000000-0000-0000-0000-000000000000','live';
  return coalesce((select jsonb_agg(jsonb_build_object('emp',g.employee_id,'t',g.t,'lat',g.lat,'lng',g.lng))
   from (select distinct on (p.employee_id) p.employee_id,p.t,p.lat,p.lng from public.track_points p
         join public.track_cfg f on f.employee_id=p.employee_id and f.is_on
         where p.client_id=c and p.t>now()-interval '1 day' order by p.employee_id,p.t desc) g),'[]'::jsonb);
end $$;
create or replace function public.track_day(emp uuid, d date) returns jsonb language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); a timestamptz:=(d::timestamp at time zone 'Asia/Kolkata');
begin
  if not app_private.track_can_view() then raise exception 'No access to tracking'; end if;
  if not exists(select 1 from public.employees where id=emp and client_id=c) then raise exception 'Not found'; end if;
  insert into public.track_views(client_id,viewer,employee_id,kind) values(c,(select auth.uid()),emp,'day '||d);
  return coalesce((select jsonb_agg(jsonb_build_object('t',t,'lat',lat,'lng',lng,'acc',acc,'steps',steps) order by t)
    from (select * from public.track_points where employee_id=emp and client_id=c and t>=a and t<a+interval '1 day' order by t limit 3000) q),'[]'::jsonb);
end $$;
create or replace function public.track_who_viewed(emp uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not app_private.track_is_admin() then raise exception 'Only Admin'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('viewer',viewer,'kind',kind,'at',at) order by at desc) from (select * from public.track_views where client_id=app_private.my_client() and employee_id=emp order by at desc limit 100) q),'[]'::jsonb);
end $$;
revoke all on function public.track_my_cfg(),public.track_push(jsonb),public.track_admin_get(),public.track_set(uuid[],boolean,text),public.track_set_settings(int,int,int,int,time,time),public.track_set_viewers(uuid[]),public.track_live(),public.track_day(uuid,date),public.track_who_viewed(uuid) from public,anon;
grant execute on function public.track_my_cfg(),public.track_push(jsonb),public.track_admin_get(),public.track_set(uuid[],boolean,text),public.track_set_settings(int,int,int,int,time,time),public.track_set_viewers(uuid[]),public.track_live(),public.track_day(uuid,date),public.track_who_viewed(uuid) to authenticated;
