alter table public.branches add column if not exists lat double precision, add column if not exists lng double precision, add column if not exists radius_m int not null default 200;
alter table public.attendance add column if not exists in_geo jsonb, add column if not exists out_geo jsonb;
create table if not exists public.punch_cfg(client_id uuid not null, employee_id uuid primary key references public.employees(id) on delete cascade, selfie boolean not null default false);
alter table public.punch_cfg enable row level security;
revoke all on public.punch_cfg from anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('selfies','selfies',false,1048576,array['image/jpeg']) on conflict (id) do nothing;
drop policy if exists selfies_ins on storage.objects; drop policy if exists selfies_sel on storage.objects;
create policy selfies_ins on storage.objects for insert to authenticated with check (bucket_id='selfies' and (storage.foldername(name))[1]=app_private.my_employee()::text);
create policy selfies_sel on storage.objects for select to authenticated using (bucket_id='selfies' and (
  app_private.is_hr() or (storage.foldername(name))[1]=app_private.my_employee()::text
  or exists(select 1 from public.employees e where e.id::text=(storage.foldername(name))[1] and (e.manager_id=app_private.my_employee() or e.functional_manager_id=app_private.my_employee()))));

create or replace function public.punch_my_cfg() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare e uuid:=app_private.my_employee(); r record;
begin
  if e is null then return jsonb_build_object('selfie',false); end if;
  select b.name,b.lat,b.lng,b.radius_m into r from public.employees m left join public.branches b on b.id=m.branch_id where m.id=e;
  return jsonb_build_object('emp',e,'selfie',coalesce((select selfie from public.punch_cfg where employee_id=e),false),
    'branch',case when r.lat is null then null else jsonb_build_object('name',r.name,'lat',r.lat,'lng',r.lng,'radius',r.radius_m) end);
end $$;

create or replace function public.punch_cfg_get() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c uuid:=app_private.my_client();
begin
  if not app_private.track_is_admin() then raise exception 'Only Admin'; end if;
  return jsonb_build_object('cfg',coalesce((select jsonb_agg(jsonb_build_object('emp',employee_id,'selfie',selfie)) from public.punch_cfg where client_id=c),'[]'::jsonb),
    'branches',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'lat',lat,'lng',lng,'radius',radius_m) order by name) from public.branches where client_id=c),'[]'::jsonb));
end $$;
create or replace function public.punch_cfg_set(emps uuid[], selfie_ boolean) returns int language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); n int;
begin
  if not app_private.track_is_admin() then raise exception 'Only Admin'; end if;
  insert into public.punch_cfg(client_id,employee_id,selfie) select c,e.id,selfie_ from public.employees e where e.client_id=c and e.id=any(emps)
  on conflict (employee_id) do update set selfie=excluded.selfie;
  get diagnostics n=row_count; return n;
end $$;
create or replace function public.branch_geo_set(b uuid, lat_ double precision, lng_ double precision, radius_ int) returns void language plpgsql security definer set search_path='' as $$
begin
  if not app_private.track_is_admin() then raise exception 'Only Admin'; end if;
  if lat_ not between -90 and 90 or lng_ not between -180 and 180 then raise exception 'Bad location'; end if;
  update public.branches set lat=lat_,lng=lng_,radius_m=greatest(50,least(coalesce(radius_,200),5000)) where id=b and client_id=app_private.my_client();
end $$;

create or replace function public.punch_geo(ts timestamptz default null, lat_ double precision default null, lng_ double precision default null, acc_ real default null, photo text default null, reason text default null, offline boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare emp uuid:=app_private.my_employee(); cl uuid:=app_private.my_client(); t timestamptz:=coalesce(ts,now()); d date; r record; b record; dist double precision; far boolean:=false; need boolean; g jsonb; kind text;
begin
  if emp is null then raise exception 'No employee is linked to this login'; end if;
  if ts is not null and not offline then t:=now(); end if;
  if t>now()+interval '2 minutes' then raise exception 'Punch time is in the future'; end if;
  if t<now()-interval '3 days' then raise exception 'Punch is older than 3 days. Ask HR to correct it'; end if;
  if photo is not null and split_part(photo,'/',1)<>emp::text then raise exception 'Bad photo'; end if;
  select br.lat,br.lng,br.radius_m,br.name into b from public.employees m left join public.branches br on br.id=m.branch_id where m.id=emp;
  need:=coalesce((select selfie from public.punch_cfg where employee_id=emp),false);
  if need and photo is null and not offline then raise exception 'Selfie is needed for your punch'; end if;
  if b.lat is not null then
    if lat_ is null or lng_ is null then
      if not offline then raise exception 'Location is needed. Turn on GPS and try again'; end if;
    else
      dist:=2*6371000*asin(sqrt(power(sin(radians(lat_-b.lat)/2),2)+cos(radians(b.lat))*cos(radians(lat_))*power(sin(radians(lng_-b.lng)/2),2)));
      far:=dist>b.radius_m;
      if far and coalesce(btrim(reason),'')='' then raise exception 'OUTSIDE: You are % m from %. Give a reason to punch from here',round(dist),b.name; end if;
    end if;
  end if;
  g:=jsonb_strip_nulls(jsonb_build_object('lat',lat_,'lng',lng_,'acc',acc_,'dist',round(dist),'far',far,'photo',photo,'reason',nullif(btrim(coalesce(reason,'')),''),'offline',offline,'nophoto',(need and photo is null)));
  d:=(t at time zone 'Asia/Kolkata')::date;
  select * into r from public.attendance where employee_id=emp and work_date=d;
  if r.id is null then
    insert into public.attendance(client_id,employee_id,work_date,in_time,source,in_geo,note) values(cl,emp,d,t,case when offline then 'App-offline' else 'GPS selfie' end,g,case when offline then 'Saved on phone without internet; phone time used' end);
    kind:='in';
  elsif r.out_time is null then
    if t-r.in_time<interval '5 minutes' then raise exception 'Punch-out is less than 5 minutes after punch-in'; end if;
    update public.attendance set out_time=t,updated_at=now(),out_geo=g where id=r.id; kind:='out';
  else raise exception 'You have already punched out that day'; end if;
  return jsonb_build_object('kind',kind,'dist',round(dist),'far',far);
end $$;

create or replace function public.punch_log(d date) returns jsonb language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client();
begin
  if not app_private.is_hr() then raise exception 'Only HR or Admin'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('emp',a.employee_id,'name',e.name,'in',a.in_time,'out',a.out_time,'src',a.source,'in_geo',a.in_geo,'out_geo',a.out_geo) order by a.in_time)
    from public.attendance a join public.employees e on e.id=a.employee_id where a.client_id=c and a.work_date=d and (a.in_geo is not null or a.out_geo is not null)),'[]'::jsonb);
end $$;
revoke all on function public.punch_my_cfg(),public.punch_cfg_get(),public.punch_cfg_set(uuid[],boolean),public.branch_geo_set(uuid,double precision,double precision,int),public.punch_geo(timestamptz,double precision,double precision,real,text,text,boolean),public.punch_log(date) from public,anon;
grant execute on function public.punch_my_cfg(),public.punch_cfg_get(),public.punch_cfg_set(uuid[],boolean),public.branch_geo_set(uuid,double precision,double precision,int),public.punch_geo(timestamptz,double precision,double precision,real,text,text,boolean),public.punch_log(date) to authenticated;
