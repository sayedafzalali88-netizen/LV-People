-- punch location v2: a place can be for specific days (valid_from..valid_to) or permanent (both null); the employee asks from the punch screen
alter table public.punch_loc add column if not exists valid_from date, add column if not exists valid_to date, add column if not exists reason text, add column if not exists src text;

create or replace function public.punch_loc_list() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); me uuid:=app_private.my_employee();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'emp',l.employee_id,'name',l.name,'use_branch',l.use_branch,'lat',l.lat,'lng',l.lng,'radius',l.radius_m,'status',l.status,'note',l.note,'at',l.created_at,'vf',l.valid_from,'vt',l.valid_to,'reason',l.reason,'src',l.src) order by l.created_at)
    from public.punch_loc l where l.client_id=c and (l.employee_id=me or app_private.punch_loc_may(l.employee_id))),'[]'::jsonb);
end $$;

drop function if exists public.punch_loc_add(uuid,text,double precision,double precision,int);
create or replace function public.punch_loc_add(emp uuid, name_ text, lat_ double precision, lng_ double precision, radius_ int, from_ date default null, to_ date default null) returns uuid language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); nid uuid;
begin
  if not app_private.is_hr() then raise exception 'Only HR or Admin can add a punch location'; end if;
  if not exists(select 1 from public.employees e where e.id=emp and e.client_id=c) then raise exception 'Not found'; end if;
  if coalesce(btrim(name_),'')='' or lat_ not between -90 and 90 or lng_ not between -180 and 180 then raise exception 'Place name and a valid location are needed'; end if;
  if (from_ is null)<>(to_ is null) or to_<from_ then raise exception 'Give both dates, or leave both empty for permanent'; end if;
  if from_ is null and (select count(*) from public.punch_loc p where p.employee_id=emp and p.status in ('pending','approved') and not p.use_branch and p.valid_from is null)>=3 then raise exception 'Up to 3 permanent places per employee'; end if;
  insert into public.punch_loc(client_id,employee_id,name,lat,lng,radius_m,valid_from,valid_to,src) values(c,emp,btrim(name_),lat_,lng_,greatest(50,least(coalesce(radius_,200),5000)),from_,to_,'hr') returning punch_loc.id into nid;
  return nid;
end $$;

-- the employee's own request, raised from the punch screen
create or replace function public.punch_loc_request(name_ text, lat_ double precision, lng_ double precision, from_ date default null, to_ date default null, reason_ text default null) returns uuid language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); emp uuid:=app_private.my_employee(); nid uuid; ex uuid;
begin
  if emp is null then raise exception 'No employee is linked to this login'; end if;
  if coalesce(btrim(name_),'')='' or lat_ not between -90 and 90 or lng_ not between -180 and 180 then raise exception 'Place name and a valid location are needed'; end if;
  if (from_ is null)<>(to_ is null) or to_<from_ then raise exception 'Give both dates, or leave both empty for permanent'; end if;
  if to_ is not null and (to_>current_date+90 or from_<current_date-3) then raise exception 'Days must be within the next 90 days'; end if;
  select p.id into ex from public.punch_loc p where p.employee_id=emp and not p.use_branch and p.status in ('pending','approved')
    and 2*6371000*asin(sqrt(power(sin(radians(lat_-p.lat)/2),2)+cos(radians(p.lat))*cos(radians(lat_))*power(sin(radians(lng_-p.lng)/2),2)))<=100
    and (p.valid_from is null or (from_ is not null and p.valid_from<=from_ and p.valid_to>=to_)) limit 1;
  if ex is not null then return ex; end if;
  if (select count(*) from public.punch_loc p where p.employee_id=emp and p.status='pending')>=10 then raise exception 'Too many requests are waiting. Ask HR'; end if;
  if from_ is null and (select count(*) from public.punch_loc p where p.employee_id=emp and p.status in ('pending','approved') and not p.use_branch and p.valid_from is null)>=3 then raise exception 'Up to 3 permanent places per employee'; end if;
  insert into public.punch_loc(client_id,employee_id,name,lat,lng,radius_m,valid_from,valid_to,reason,src) values(c,emp,btrim(name_),lat_,lng_,200,from_,to_,nullif(btrim(coalesce(reason_,'')),''),'punch') returning punch_loc.id into nid;
  return nid;
end $$;

create or replace function public.punch_geo(ts timestamptz default null, lat_ double precision default null, lng_ double precision default null, acc_ real default null, photo text default null, reason text default null, offline boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare emp uuid:=app_private.my_employee(); cl uuid:=app_private.my_client(); t timestamptz:=coalesce(ts,now()); d date; r record; b record; c record; dist double precision; best double precision; bestname text; inside boolean:=false; hasc boolean:=false; far boolean:=false; need boolean; g jsonb; kind text; anyrows boolean; anyappr boolean; unappr boolean; locok boolean:=false; dd double precision; pendnear boolean:=false;
begin
  if emp is null then raise exception 'No employee is linked to this login'; end if;
  if ts is not null and not offline then t:=now(); end if;
  if t>now()+interval '2 minutes' then raise exception 'Punch time is in the future'; end if;
  if t<now()-interval '3 days' then raise exception 'Punch is older than 3 days. Ask HR to correct it'; end if;
  if photo is not null and split_part(photo,'/',1)<>emp::text then raise exception 'Bad photo'; end if;
  select br.lat,br.lng,br.radius_m,br.name into b from public.employees m left join public.branches br on br.id=m.branch_id where m.id=emp;
  need:=coalesce((select selfie from public.punch_cfg where employee_id=emp),false);
  if need and photo is null and not offline then raise exception 'Selfie is needed for your punch'; end if;
  d:=(t at time zone 'Asia/Kolkata')::date;
  select exists(select 1 from public.punch_loc l where l.employee_id=emp) into anyrows;
  select exists(select 1 from public.punch_loc l where l.employee_id=emp and l.status='approved' and (l.valid_from is null or d>=l.valid_from) and (l.valid_to is null or d<=l.valid_to)) into anyappr;
  unappr:=anyrows and not anyappr;
  locok:=exists(select 1 from public.app_store s where s.client_id=cl and s.store='LOCR' and (s.data->>'emp')::int=app_private.my_num() and s.data->>'st'='Approved' and (s.data->>'from')<=d::text and (s.data->>'to')>=d::text);
  if lat_ is not null and lng_ is not null then
    pendnear:=exists(select 1 from public.punch_loc l where l.employee_id=emp and l.status='pending' and not l.use_branch and l.lat is not null and (l.valid_from is null or d>=l.valid_from) and (l.valid_to is null or d<=l.valid_to)
      and 2*6371000*asin(sqrt(power(sin(radians(lat_-l.lat)/2),2)+cos(radians(l.lat))*cos(radians(lat_))*power(sin(radians(lng_-l.lng)/2),2)))<=l.radius_m);
  end if;
  if lat_ is null or lng_ is null then
    if not offline and (b.lat is not null or anyappr) then raise exception 'Location is needed. Turn on GPS and try again'; end if;
  else
    for c in
      select p.nm,p.la,p.ln,p.rad from (
        select case when l.use_branch then b.name else l.name end nm, case when l.use_branch then b.lat else l.lat end la, case when l.use_branch then b.lng else l.lng end ln, case when l.use_branch then b.radius_m else l.radius_m end rad
          from public.punch_loc l where l.employee_id=emp and l.status='approved' and (l.valid_from is null or d>=l.valid_from) and (l.valid_to is null or d<=l.valid_to)
        union all
        select b.name,b.lat,b.lng,b.radius_m where not anyappr
      ) p where p.la is not null
    loop
      hasc:=true;
      dd:=2*6371000*asin(sqrt(power(sin(radians(lat_-c.la)/2),2)+cos(radians(c.la))*cos(radians(lat_))*power(sin(radians(lng_-c.ln)/2),2)));
      if best is null or dd<best then best:=dd; bestname:=c.nm; end if;
      if dd<=c.rad then inside:=true; end if;
    end loop;
    if not hasc and anyrows and not anyappr and not offline and not locok and not pendnear and coalesce(btrim(reason),'')='' then raise exception 'OUTSIDE: Your punch location is not approved yet. Ask approval for this place'; end if;
    if hasc then
      dist:=best; far:=not inside;
      if far and not locok and not pendnear and coalesce(btrim(reason),'')='' then raise exception 'OUTSIDE: You are % m from %. Give a reason to punch from here',round(dist),bestname; end if;
    end if;
  end if;
  g:=jsonb_strip_nulls(jsonb_build_object('lat',lat_,'lng',lng_,'acc',acc_,'dist',round(dist),'far',far,'photo',photo,'reason',nullif(btrim(coalesce(reason,'')),''),'offline',offline,'nophoto',(need and photo is null),'unapproved',unappr,'locreq',(far and locok)));
  select * into r from public.attendance a where a.employee_id=emp and a.work_date=d;
  if r.id is null then
    insert into public.attendance(client_id,employee_id,work_date,in_time,source,in_geo,note) values(cl,emp,d,t,case when offline then 'App-offline' else 'GPS selfie' end,g,case when offline then 'Saved on phone without internet; phone time used' end);
    kind:='in';
  elsif r.out_time is null then
    if t-r.in_time<interval '5 minutes' then raise exception 'Punch-out is less than 5 minutes after punch-in'; end if;
    update public.attendance a set out_time=t,updated_at=now(),out_geo=g where a.id=r.id; kind:='out';
  else raise exception 'You have already punched out that day'; end if;
  return jsonb_build_object('kind',kind,'dist',round(dist),'far',far);
end $$;
revoke all on function public.punch_loc_add(uuid,text,double precision,double precision,int,date,date), public.punch_loc_request(text,double precision,double precision,date,date,text) from public,anon;
grant execute on function public.punch_loc_add(uuid,text,double precision,double precision,int,date,date), public.punch_loc_request(text,double precision,double precision,date,date,text) to authenticated;
