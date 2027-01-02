-- The field officer of a site saves its GPS point (attendance QR and round checkpoints) with a photo; HR prints the sticker.
-- Applied as migration site_gps_officer (2 Jan 2027).
-- Also: guards, supervisors and officers can save their own Daily Surveillance entries (store SVR was refused by the server),
-- and the selfies bucket is limited to the own company.
alter table public.site_qr add column by_num integer, add column acc integer, add column photo text, add column taken_at timestamptz, add column retake boolean not null default false;

-- is this employee the field officer of the site (the one of the site, or else the one of the client)
create function app_private.is_site_fo(cl_ bigint, site_ bigint) returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce((select coalesce(nullif(z.v->>'fo','0'),c.data->>'fo')=app_private.my_num()::text
    from public.app_store c, lateral jsonb_array_elements(case when jsonb_typeof(c.data->'sl')='array' then c.data->'sl' else '[]'::jsonb end) z(v)
    where c.client_id=app_private.my_client() and c.store='CLCLI' and c.key='id:'||cl_ and z.v->>'id'=site_::text limit 1),false)
$f$;
revoke all on function app_private.is_site_fo(bigint,bigint) from public;

create function app_private.site_qr_json(r public.site_qr) returns jsonb language sql immutable set search_path to '' as $f$
  select jsonb_build_object('cl',r.cl,'site',r.site,'req',r.req,'code',r.code,'lat',r.lat,'lng',r.lng,'radius',r.radius_m,'by',r.by_num,'acc',r.acc,'photo',r.photo,'at',r.taken_at,'retake',r.retake)
$f$;
revoke all on function app_private.site_qr_json(public.site_qr) from public;

create or replace function public.site_qr_list() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not app_private.is_hr() then raise exception 'Only HR or Admin'; end if;
  return coalesce((select jsonb_agg(app_private.site_qr_json(q)) from public.site_qr q where q.client_id=app_private.my_client()),'[]'::jsonb);
end $f$;

drop function public.site_qr_set(bigint,bigint,boolean,double precision,double precision,integer,boolean);
create function public.site_qr_set(cl_ bigint, site_ bigint, req_ boolean default null, lat_ double precision default null, lng_ double precision default null, radius_ integer default null, newcode boolean default false, retake_ boolean default null)
 returns jsonb language plpgsql security definer set search_path to '' as $f$
declare c uuid:=app_private.my_client(); r public.site_qr; n text;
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
    code=case when newcode then n else q.code end,
    by_num=case when lat_ is null then q.by_num else app_private.my_num() end,acc=case when lat_ is null then q.acc end,photo=case when lat_ is null then q.photo end,
    taken_at=case when lat_ is null then q.taken_at else now() end,retake=case when lat_ is null then coalesce(retake_,q.retake) else false end,
    updated_by=app_private.my_employee(),updated_at=now()
   where q.client_id=c and q.cl=cl_ and q.site=site_ returning * into r;
  return app_private.site_qr_json(r);
end $f$;

-- the officer: the state of the own sites (never the code)
create function public.site_gps_mine() returns jsonb language sql stable security definer set search_path to '' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('cl',(c.data->>'id')::bigint,'site',(z.v->>'id')::bigint,'set',q.lat is not null,'retake',coalesce(q.retake,false),'acc',q.acc)),'[]'::jsonb)
    from public.app_store c cross join lateral jsonb_array_elements(case when jsonb_typeof(c.data->'sl')='array' then c.data->'sl' else '[]'::jsonb end) z(v)
    left join public.site_qr q on q.client_id=c.client_id and q.cl=(c.data->>'id')::bigint and q.site=(z.v->>'id')::bigint
   where c.client_id=app_private.my_client() and c.store='CLCLI' and coalesce(c.data->>'active','true')<>'false' and coalesce(z.v->>'active','true')<>'false'
     and coalesce(nullif(z.v->>'fo','0'),c.data->>'fo')=app_private.my_num()::text
$f$;

-- save a point: cp_ null = the gate of the site (attendance QR), else a round checkpoint. Once saved only HR can open it again.
create function public.site_gps_save(cl_ bigint, site_ bigint, cp_ bigint, lat_ double precision, lng_ double precision, acc_ real, photo_ text)
 returns jsonb language plpgsql security definer set search_path to '' as $f$
declare c uuid:=app_private.my_client(); r public.site_qr; x jsonb; hr integer[];
begin
  if c is null or not app_private.is_site_fo(cl_,site_) then raise exception 'You are not the field officer of this site'; end if;
  if lat_ is null or lng_ is null or lat_ not between -90 and 90 or lng_ not between -180 and 180 then raise exception 'A valid location is needed'; end if;
  if acc_ is null or acc_<0 or acc_>50 then raise exception 'The GPS is not exact enough. Go in the open and try again'; end if;
  if photo_ is null or photo_ not like app_private.my_employee()::text||'/%' or length(photo_)>200 then raise exception 'The photo of the place is needed'; end if;
  select array_agg(e.num_id) into hr from public.profiles p join public.employees e on e.id=p.employee_id where p.client_id=c and p.active and p.role in ('admin','hr');
  if cp_ is null then
    insert into public.site_qr(client_id,cl,site,code) values(c,cl_,site_,'AT'||upper(substr(md5(gen_random_uuid()::text),1,8))) on conflict do nothing;
    select * into r from public.site_qr q where q.client_id=c and q.cl=cl_ and q.site=site_ for update;
    if r.lat is not null and not r.retake then raise exception 'This place is already saved. Ask HR to open it again'; end if;
    update public.site_qr q set lat=lat_,lng=lng_,acc=round(acc_),photo=photo_,by_num=app_private.my_num(),taken_at=now(),retake=false,updated_by=app_private.my_employee(),updated_at=now()
     where q.client_id=c and q.cl=cl_ and q.site=site_;
    return jsonb_build_object('hr',to_jsonb(hr));
  end if;
  select s.data into x from public.app_store s where s.client_id=c and s.store='SVC' and s.key='id:'||cp_ and s.data->>'cl'=cl_::text and s.data->>'site'=site_::text for update;
  if x is null then raise exception 'Checkpoint not found'; end if;
  if coalesce(x->>'lat','')<>'' and coalesce(x->>'gre','')<>'1' then raise exception 'This place is already saved. Ask HR to open it again'; end if;
  x:=(x-'gre')||jsonb_build_object('lat',lat_,'lng',lng_,'gacc',round(acc_),'gby',app_private.my_num(),'gph',photo_,'gat',to_char(now() at time zone 'Asia/Kolkata','YYYY-MM-DD HH24:MI'));
  perform set_config('app.site_gps','1',true);
  update public.app_store s set data=x where s.client_id=c and s.store='SVC' and s.key='id:'||cp_;
  perform set_config('app.site_gps','',true);
  return jsonb_build_object('hr',to_jsonb(hr),'cp',x);
end $f$;
revoke all on function public.site_qr_set(bigint,bigint,boolean,double precision,double precision,integer,boolean,boolean), public.site_gps_mine(), public.site_gps_save(bigint,bigint,bigint,double precision,double precision,real,text) from public, anon;
grant execute on function public.site_qr_set(bigint,bigint,boolean,double precision,double precision,integer,boolean,boolean), public.site_gps_mine(), public.site_gps_save(bigint,bigint,bigint,double precision,double precision,real,text) to authenticated, service_role;

do $do$
declare f text; a text; b text;
begin
  f:=pg_get_functiondef('app_private.emp_store(text)'::regprocedure);
  a:='''CLDUTY'','; if position(a in f)=0 then raise exception 'emp_store'; end if;
  execute replace(f,a,'''SVR'','||a);
  f:=pg_get_functiondef('app_private.store_guard()'::regprocedure);
  a:='  if app_private.ap_payroll_store(new.store) and app_private.ap_payroll_ok() then return new; end if;';
  if (length(f)-length(replace(f,a,'')))<>length(a) then raise exception 'store_guard'; end if;
  b:='  -- the field officer saves the GPS of a checkpoint, only through site_gps_save
  if tg_op = ''UPDATE'' and new.store = ''SVC'' and current_setting(''app.site_gps'', true) = ''1'' then return new; end if;
  -- Daily Surveillance: a new entry only in the own name; an entry of someone else can only be closed (incident) or given an out time (gate), by a person of that site
  if new.store = ''SVR'' then
    declare ex jsonb;
    begin
      if me is null or new.key <> ''id:'' || coalesce(new.data->>''id'','''') then raise exception ''Not allowed''; end if;
      if tg_op = ''UPDATE'' then ex := old.data; if old.key <> new.key or old.store <> new.store then raise exception ''Not allowed''; end if;
      else select s.data into ex from public.app_store s where s.client_id = new.client_id and s.store = ''SVR'' and s.key = new.key; end if;
      if ex is null then
        if (new.data->>''emp'') = me::text and (new.data->>''by'') = me::text then return new; end if;
        raise exception ''An entry can be saved only in your own name'';
      end if;
      if app_private.involved(ex, me) and (new.data - ''st'' - ''data'') = (ex - ''st'' - ''data'')
         and ((new.data->''data'') - ''close'' - ''out'') = ((ex->''data'') - ''close'' - ''out'') then return new; end if;
      raise exception ''A saved entry cannot be changed'';
    end;
  end if;

';
  execute replace(f,a,b||a);
end $do$;

-- photos: own, or HR / the manager of that person, always inside the own company (before, any HR could read the photos of every company)
drop policy selfies_sel on storage.objects;
create policy selfies_sel on storage.objects for select to authenticated using (bucket_id='selfies' and (
  (storage.foldername(objects.name))[1]=(app_private.my_employee())::text
  or exists(select 1 from public.employees e where e.id::text=(storage.foldername(objects.name))[1] and e.client_id=app_private.my_client()
    and (app_private.is_hr() or e.manager_id=app_private.my_employee() or e.functional_manager_id=app_private.my_employee()))));
notify pgrst, 'reload schema';
