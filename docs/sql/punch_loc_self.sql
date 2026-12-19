-- an employee can raise a punch-location request for their own ID; HR/Admin can still add for anyone
create or replace function public.punch_loc_add(emp uuid, name_ text, lat_ double precision, lng_ double precision, radius_ int) returns uuid language plpgsql security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); nid uuid;
begin
  if not app_private.is_hr() and emp is distinct from app_private.my_employee() then raise exception 'You can ask a punch location only for yourself'; end if;
  if not exists(select 1 from public.employees e where e.id=emp and e.client_id=c) then raise exception 'Not found'; end if;
  if coalesce(btrim(name_),'')='' or lat_ not between -90 and 90 or lng_ not between -180 and 180 then raise exception 'Place name and a valid location are needed'; end if;
  if (select count(*) from public.punch_loc p where p.employee_id=emp and p.status in ('pending','approved') and not p.use_branch)>=3 then raise exception 'Up to 3 places per employee'; end if;
  insert into public.punch_loc(client_id,employee_id,name,lat,lng,radius_m) values(c,emp,btrim(name_),lat_,lng_,greatest(50,least(coalesce(radius_,200),5000))) returning punch_loc.id into nid;
  return nid;
end $$;
