-- Attendance QR of a client site. The code is never readable by an employee: no direct access to the table, only the functions below.
-- Applied as migration site_attendance_qr (2 Jan 2027).
create table public.site_qr(
  client_id uuid not null references public.clients(id) on delete cascade,
  cl bigint not null, site bigint not null,
  req boolean not null default false,
  code text not null,
  lat double precision, lng double precision,
  radius_m integer not null default 150 check (radius_m between 50 and 2000),
  updated_by uuid, updated_at timestamptz not null default now(),
  primary key (client_id,cl,site),
  check (not req or (lat is not null and lng is not null))
);
alter table public.site_qr enable row level security;
revoke all on public.site_qr from anon, authenticated;
create trigger ro_guard before insert or delete or update on public.site_qr for each row execute function app_private.ro_guard();

-- the sites whose QR the logged-in person must scan on day d (none = punch as before).
-- needed only when every site the person is posted at that day has its QR on; an approved location request of that day lifts it.
create function app_private.my_site_qr(d date)
 returns table(cl bigint, site bigint, code text, lat double precision, lng double precision, radius_m integer, cname text, sname text)
 language sql stable security definer set search_path to '' as $f$
  with me as (select app_private.my_client() c, app_private.my_num() n),
  m as (select s.data x from public.app_store s, me where s.client_id=me.c and s.store='CLMAP' and s.data->>'emp'=me.n::text),
  act as (select x from m where x->>'from'<=d::text and (coalesce(x->>'to','')='' or x->>'to'>=d::text) and (coalesce(x->>'end','')='' or x->>'end'>=d::text)),
  live as (select x from act a where not exists(select 1 from act b where coalesce(b.x->>'back','') not in ('','0') and b.x->>'back'=a.x->>'id')),
  p as (select distinct c.data->>'name' cname, (c.data->>'id')::bigint cl, z.v from live, me, public.app_store c,
      lateral (select coalesce(
        (select e.v from jsonb_array_elements(case when jsonb_typeof(c.data->'sl')='array' then c.data->'sl' else '[]'::jsonb end) e(v) where e.v->>'id'=live.x->>'site' limit 1),
        case when jsonb_typeof(c.data->'sl')='array' then c.data->'sl'->0 end,
        '{"id":0,"name":"Main site"}'::jsonb) v) z
      where c.client_id=me.c and c.store='CLCLI' and c.data->>'id'=live.x->>'cl'),
  j as (select p.cl,(p.v->>'id')::bigint site,q.code,q.lat,q.lng,q.radius_m,p.cname,coalesce(p.v->>'name','Main site') sname,coalesce(q.req,false) req
      from p cross join me left join public.site_qr q on q.client_id=me.c and q.cl=p.cl and q.site=(p.v->>'id')::bigint)
  select j.cl,j.site,j.code,j.lat,j.lng,j.radius_m,j.cname,j.sname from j, me
   where not exists(select 1 from j k where not k.req)
     and not exists(select 1 from public.app_store s where s.client_id=me.c and s.store='LOCR' and s.data->>'emp'=me.n::text and s.data->>'st'='Approved' and s.data->>'from'<=d::text and s.data->>'to'>=d::text)
$f$;
revoke all on function app_private.my_site_qr(date) from public;

create function public.site_qr_list() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not app_private.is_hr() then raise exception 'Only HR or Admin'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('cl',q.cl,'site',q.site,'req',q.req,'code',q.code,'lat',q.lat,'lng',q.lng,'radius',q.radius_m)) from public.site_qr q where q.client_id=app_private.my_client()),'[]'::jsonb);
end $f$;

-- creates or changes the QR of one site; a null leaves that value as it is; newcode closes the old sticker
create function public.site_qr_set(cl_ bigint, site_ bigint, req_ boolean default null, lat_ double precision default null, lng_ double precision default null, radius_ integer default null, newcode boolean default false)
 returns jsonb language plpgsql security definer set search_path to '' as $f$
declare c uuid:=app_private.my_client(); r record; n text;
begin
  if c is null or not app_private.is_hr() then raise exception 'Only HR or Admin'; end if;
  if not exists(select 1 from public.app_store s where s.client_id=c and s.store='CLCLI' and s.data->>'id'=cl_::text
    and (site_=0 or exists(select 1 from jsonb_array_elements(case when jsonb_typeof(s.data->'sl')='array' then s.data->'sl' else '[]'::jsonb end) e(v) where e.v->>'id'=site_::text))) then raise exception 'Site not found'; end if;
  if (lat_ is null)<>(lng_ is null) or lat_ not between -90 and 90 or lng_ not between -180 and 180 then raise exception 'A valid location is needed'; end if;
  n:='AT'||upper(substr(md5(gen_random_uuid()::text),1,8));
  insert into public.site_qr(client_id,cl,site,code) values(c,cl_,site_,n) on conflict do nothing;
  select * into r from public.site_qr q where q.client_id=c and q.cl=cl_ and q.site=site_ for update;
  if req_ and coalesce(lat_,r.lat) is null then raise exception 'Set the GPS point of the site first'; end if;
  update public.site_qr q set req=coalesce(req_,q.req),lat=coalesce(lat_,q.lat),lng=coalesce(lng_,q.lng),radius_m=greatest(50,least(coalesce(radius_,q.radius_m),2000)),
    code=case when newcode then n else q.code end,updated_by=app_private.my_employee(),updated_at=now()
   where q.client_id=c and q.cl=cl_ and q.site=site_ returning * into r;
  return jsonb_build_object('cl',r.cl,'site',r.site,'req',r.req,'code',r.code,'lat',r.lat,'lng',r.lng,'radius',r.radius_m);
end $f$;
revoke all on function public.site_qr_list(), public.site_qr_set(bigint,bigint,boolean,double precision,double precision,integer,boolean) from public, anon;
grant execute on function public.site_qr_list(), public.site_qr_set(bigint,bigint,boolean,double precision,double precision,integer,boolean) to authenticated, service_role;

-- the phone learns only that a QR is needed and the site's name, never the code
create or replace function public.punch_my_cfg() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare e uuid:=app_private.my_employee();
begin
  if e is null then return jsonb_build_object('selfie',false); end if;
  return jsonb_build_object('emp',e,'selfie',coalesce((select selfie from public.punch_cfg where employee_id=e),true),'branch',null,
    'qr',(select jsonb_agg(jsonb_build_object('c',q.cname,'s',q.sname)) from app_private.my_site_qr((now() at time zone 'Asia/Kolkata')::date) q));
end $f$;

-- changes inside the live punch functions, as exact text replacements (each must be found once)
do $do$
declare f text; r text[]; reps text[];
begin
  f:=pg_get_functiondef('public.punch_geo(timestamptz,double precision,double precision,real,text,text,boolean)'::regprocedure);
  reps:=array[
   array['offline boolean DEFAULT false)','offline boolean DEFAULT false, qr text DEFAULT NULL::text)'],
   array['pendnear boolean:=false;','pendnear boolean:=false; q record; qn boolean:=false; qhit boolean:=false; qc text; qd double precision; qb double precision; qname text; qrad integer; qm boolean:=false; qf text;'],
   array['  if lat_ is not null and lng_ is not null then
    pendnear:=','  qc:=upper(btrim(regexp_replace(coalesce(qr,''''),''^.*MHR-AT:'','''')));
  for q in select * from app_private.my_site_qr(d) loop
    qn:=true;
    qb:=case when lat_ is not null and lng_ is not null then 2*6371000*asin(sqrt(power(sin(radians(lat_-q.lat)/2),2)+cos(radians(q.lat))*cos(radians(lat_))*power(sin(radians(lng_-q.lng)/2),2))) end;
    if q.code=qc then qm:=true; qd:=qb; qname:=q.cname||'' · ''||q.sname; qrad:=q.radius_m; exit; end if;
    if qname is null or qb<qd then qd:=qb; qname:=q.cname||'' · ''||q.sname; qrad:=q.radius_m; end if;
  end loop;
  if qn then
    if not qm and qc<>'''' then
      if not offline then raise exception ''QRBAD: This is not the attendance QR of your site''; end if; qf:=''bad'';
    elsif not qm then
      if not offline and coalesce(btrim(reason),'''')='''' then raise exception ''QRNEEDED: Scan the attendance QR at your site''; end if; qf:=''none'';
    end if;
    if qd is not null and qd-least(greatest(coalesce(acc_,0),0),50)>qrad then
      if not offline then raise exception ''QRFAR: You are % m from %. Go to the site and punch again'',round(qd),qname; end if; qf:=coalesce(qf,''far'');
    elsif qd is null then qf:=coalesce(qf,''nogps''); end if;
    qhit:=qf is null; if qhit then unappr:=false; end if;
  end if;
  if lat_ is not null and lng_ is not null then
    pendnear:='],
   array['if not hasc and not anyappr and not offline','if not qn and not hasc and not anyappr and not offline'],
   array['dist:=best; far:=not inside;','dist:=best; far:=not inside and not qhit;'],
   array['if far and not locok','if far and not qn and not locok'],
   array['  g:=jsonb_strip_nulls(','  if qn then dist:=qd; end if;
  g:=jsonb_strip_nulls('],
   array['''locreq'',(far and locok)','''locreq'',(far and locok),''qr'',case when qhit then ''ok'' else qf end,''site'',qname'],
   array['  return jsonb_build_object(''kind''','  if qn and not qhit and lat_ is not null and lng_ is not null and not exists(select 1 from public.punch_loc l where l.employee_id=emp and l.src=''noqr'' and l.valid_from=d) then
    insert into public.punch_loc(client_id,employee_id,name,lat,lng,radius_m,valid_from,valid_to,reason,src) values(cl,emp,qname||'' (without QR)'',lat_,lng_,200,d,d,coalesce(nullif(btrim(coalesce(reason,'''')),''''),''Offline punch, QR not confirmed''),''noqr'');
  end if;
  return jsonb_build_object(''kind''']
  ];
  foreach r slice 1 in array reps loop
    if (length(f)-length(replace(f,r[1],'')))<>length(r[1]) then raise exception 'not found once: %',r[1]; end if;
    f:=replace(f,r[1],r[2]);
  end loop;
  drop function public.punch_geo(timestamptz,double precision,double precision,real,text,text,boolean);
  execute f;
  -- the old browser punch has no QR, selfie or place: it is closed for people who must scan
  f:=pg_get_functiondef('public.punch()'::regprocedure);
  r[1]:='  select * into r from public.attendance';
  if position(r[1] in f)=0 then raise exception 'punch'; end if;
  execute replace(f,r[1],'  if exists(select 1 from app_private.my_site_qr(d)) then raise exception ''Scan the attendance QR at your site to punch''; end if;
'||r[1]);
  f:=pg_get_functiondef('public.punch_at(timestamptz)'::regprocedure);
  if position(r[1] in f)=0 then raise exception 'punch_at'; end if;
  execute replace(f,r[1],'  if exists(select 1 from app_private.my_site_qr(d)) then raise exception ''Scan the attendance QR at your site to punch''; end if;
'||r[1]);
end $do$;
revoke all on function public.punch_geo(timestamptz,double precision,double precision,real,text,text,boolean,text) from public, anon;
grant execute on function public.punch_geo(timestamptz,double precision,double precision,real,text,text,boolean,text) to authenticated, service_role;
