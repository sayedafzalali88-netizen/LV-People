-- Tracking v2: (1) record only inside the employee's own Time Office shift, (2) only Admin can see tracking, (3) nightly 90-day clean-up
-- shift window of one employee number on one date: {s,e,wo} minutes of the day, or null when no approved assignment
create or replace function app_private.track_shift_win(cl uuid, n int, d date) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare a record; sh record; s int; e int;
begin
  select x.data into a from public.app_store x where x.client_id=cl and x.store='ASSIGN' and (x.data->>'emp')::int=n and x.data->>'st'='Approved' and x.data->>'from'<=d::text and x.data->>'to'>=d::text order by (x.data->>'id')::bigint desc limit 1;
  if a.data is null then return null; end if;
  select y.data into sh from public.app_store y where y.client_id=cl and y.store='SHIFTS' and (y.data->>'id')::int=(a.data->>'shift')::int limit 1;
  if sh.data is not null then s:=(sh.data->>'start')::int; e:=(sh.data->>'end')::int;
  else case (a.data->>'shift')::int when 1 then s:=540;e:=1080; when 2 then s:=570;e:=1110; when 3 then s:=600;e:=1140; when 4 then s:=630;e:=1170; when 5 then s:=780;e:=1320; when 6 then s:=1320;e:=360; else return null; end case;
  end if;
  return jsonb_build_object('s',s,'e',e,'wo',coalesce((a.data->>'wo')::int,-1)>=0 and a.data->>'wot'='F' and extract(dow from d)::int=(a.data->>'wo')::int);
end $$;

create or replace function public.track_my_cfg() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); e uuid:=app_private.my_employee(); r record; s record; n int:=app_private.my_num();
  d date:=(now() at time zone 'Asia/Kolkata')::date; w jsonb; p jsonb; wins jsonb:='[]'::jsonb; src text:='company';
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
    'from',coalesce(s.shift_from,'09:00'::time),'to',coalesce(s.shift_to,'18:00'::time),'wins',wins,'src',src);
end $$;

-- only Admin can look: the extra-viewers list is closed
delete from public.track_viewers;
create or replace function app_private.track_can_view() returns boolean language sql stable security definer set search_path='' as
$$ select app_private.track_is_admin() $$;
drop function if exists public.track_set_viewers(uuid[]);
create or replace function public.track_admin_get() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c uuid:=app_private.my_client();
begin
  if not app_private.track_is_admin() then raise exception 'Only Admin can open tracking setup'; end if;
  return jsonb_build_object(
   'cfg',coalesce((select jsonb_agg(jsonb_build_object('emp',employee_id,'on',is_on,'mode',mode)) from public.track_cfg where client_id=c),'[]'::jsonb),
   'viewers','[]'::jsonb,
   'settings',coalesce((select to_jsonb(s)-'client_id' from public.track_settings s where client_id=c),'{"every_min":2,"every_m":50,"stop_min":10,"keep_days":90,"shift_from":"09:00:00","shift_to":"18:00:00"}'::jsonb));
end $$;

-- every night: points older than the keep days (default 90) are deleted
create or replace function app_private.track_cleanup() returns int language plpgsql security definer set search_path='' as $$
declare n int; m int;
begin
  delete from public.track_points p where p.t<now()-make_interval(days=>coalesce((select s.keep_days from public.track_settings s where s.client_id=p.client_id),90));
  get diagnostics n=row_count;
  delete from public.track_views where at<now()-interval '1 year';
  return n;
end $$;
revoke all on function app_private.track_cleanup(), app_private.track_shift_win(uuid,int,date) from public,anon,authenticated;
select cron.unschedule('track-cleanup') where exists(select 1 from cron.job where jobname='track-cleanup');
select cron.schedule('track-cleanup','30 21 * * *','select app_private.track_cleanup()');
