create table if not exists public.punch_loc(
  id uuid primary key default gen_random_uuid(), client_id uuid not null,
  employee_id uuid not null references public.employees(id) on delete cascade,
  name text not null, use_branch boolean not null default false,
  lat double precision, lng double precision, radius_m int not null default 200,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  note text, created_at timestamptz not null default now(), decided_by uuid, decided_at timestamptz);
create index if not exists punch_loc_emp on public.punch_loc(employee_id);
alter table public.punch_loc enable row level security;
revoke all on public.punch_loc from anon,authenticated;

-- every new employee gets a "branch point" punch location waiting for approval
create or replace function app_private.punch_loc_new() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.branch_id is not null then
    insert into public.punch_loc(client_id,employee_id,name,use_branch) values(new.client_id,new.id,'Branch point',true);
  end if;
  return new;
end $$;
drop trigger if exists punch_loc_new_t on public.employees;
create trigger punch_loc_new_t after insert on public.employees for each row execute function app_private.punch_loc_new();

create or replace function app_private.punch_loc_may(emp uuid) returns boolean language sql stable security definer set search_path='' as $$
  select app_private.is_hr() or exists(select 1 from public.employees e where e.id=emp and (e.manager_id=app_private.my_employee() or e.functional_manager_id=app_private.my_employee())) $$;

create or replace function public.punch_loc_list() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); me uuid:=app_private.my_employee();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'emp',l.employee_id,'name',l.name,'use_branch',l.use_branch,'lat',l.lat,'lng',l.lng,'radius',l.radius_m,'status',l.status,'note',l.note,'at',l.created_at) order by l.created_at)
    from public.punch_loc l where l.client_id=c and (l.employee_id=me or app_private.punch_loc_may(l.employee_id))),'[]'::jsonb);
end $$;
create or replace function public.punch_loc_add(emp uuid, name_ text, lat_ double precision, lng_ double precision, radius_ int) returns uuid language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); nid uuid;
begin
  if not app_private.is_hr() then raise exception 'Only HR or Admin can add a punch location'; end if;
  if not exists(select 1 from public.employees e where e.id=emp and e.client_id=c) then raise exception 'Not found'; end if;
  if coalesce(btrim(name_),'')='' or lat_ not between -90 and 90 or lng_ not between -180 and 180 then raise exception 'Place name and a valid location are needed'; end if;
  if (select count(*) from public.punch_loc p where p.employee_id=emp and p.status in ('pending','approved') and not p.use_branch)>=3 then raise exception 'Up to 3 places per employee'; end if;
  insert into public.punch_loc(client_id,employee_id,name,lat,lng,radius_m) values(c,emp,btrim(name_),lat_,lng_,greatest(50,least(coalesce(radius_,200),5000))) returning punch_loc.id into nid;
  return nid;
end $$;
create or replace function public.punch_loc_decide(pl uuid, ok boolean, note_ text default null) returns void language plpgsql security definer set search_path='' as $$
declare r record;
begin
  select * into r from public.punch_loc x where x.id=pl and x.client_id=app_private.my_client();
  if r.id is null then raise exception 'Not found'; end if;
  if r.employee_id=app_private.my_employee() or not app_private.punch_loc_may(r.employee_id) then raise exception 'You cannot decide this punch location'; end if;
  update public.punch_loc set status=case when ok then 'approved' else 'rejected' end,note=nullif(btrim(coalesce(note_,'')),''),decided_by=(select auth.uid()),decided_at=now() where public.punch_loc.id=pl;
end $$;

create or replace function public.punch_geo(ts timestamptz default null, lat_ double precision default null, lng_ double precision default null, acc_ real default null, photo text default null, reason text default null, offline boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare emp uuid:=app_private.my_employee(); cl uuid:=app_private.my_client(); t timestamptz:=coalesce(ts,now()); d date; r record; b record; c record; dist double precision; best double precision; bestname text; inside boolean:=false; hasc boolean:=false; far boolean:=false; need boolean; g jsonb; kind text; anyrows boolean; anyappr boolean; unappr boolean; locok boolean:=false; dd double precision;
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
  select exists(select 1 from public.punch_loc l where l.employee_id=emp and l.status='approved') into anyappr;
  unappr:=anyrows and not anyappr;
  locok:=exists(select 1 from public.app_store s where s.client_id=cl and s.store='LOCR' and (s.data->>'emp')::int=app_private.my_num() and s.data->>'st'='Approved' and (s.data->>'from')<=d::text and (s.data->>'to')>=d::text);
  if lat_ is null or lng_ is null then
    if not offline and (b.lat is not null or anyappr) then raise exception 'Location is needed. Turn on GPS and try again'; end if;
  else
    for c in
      select p.nm,p.la,p.ln,p.rad from (
        select case when l.use_branch then b.name else l.name end nm, case when l.use_branch then b.lat else l.lat end la, case when l.use_branch then b.lng else l.lng end ln, case when l.use_branch then b.radius_m else l.radius_m end rad
          from public.punch_loc l where l.employee_id=emp and l.status='approved'
        union all
        select b.name,b.lat,b.lng,b.radius_m where not anyappr
      ) p where p.la is not null
    loop
      hasc:=true;
      dd:=2*6371000*asin(sqrt(power(sin(radians(lat_-c.la)/2),2)+cos(radians(c.la))*cos(radians(lat_))*power(sin(radians(lng_-c.ln)/2),2)));
      if best is null or dd<best then best:=dd; bestname:=c.nm; end if;
      if dd<=c.rad then inside:=true; end if;
    end loop;
    if hasc then
      dist:=best; far:=not inside;
      if far and not locok and coalesce(btrim(reason),'')='' then raise exception 'OUTSIDE: You are % m from %. Give a reason to punch from here',round(dist),bestname; end if;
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
revoke all on function public.punch_loc_list(),public.punch_loc_add(uuid,text,double precision,double precision,int),public.punch_loc_decide(uuid,boolean,text) from public,anon;
grant execute on function public.punch_loc_list(),public.punch_loc_add(uuid,text,double precision,double precision,int),public.punch_loc_decide(uuid,boolean,text) to authenticated;
