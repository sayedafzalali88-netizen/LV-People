-- Punch location: Admin/HR can delete a place (reason required). The list also returns who decided and when (for Employee 360).
create or replace function public.punch_loc_list() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c uuid:=app_private.my_client(); me uuid:=app_private.my_employee();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'emp',l.employee_id,'name',l.name,'use_branch',l.use_branch,'lat',l.lat,'lng',l.lng,'radius',l.radius_m,'status',l.status,'note',l.note,'at',l.created_at,'vf',l.valid_from,'vt',l.valid_to,'reason',l.reason,'src',l.src,
      'by',(select e.name from public.profiles p join public.employees e on e.id=p.employee_id where p.user_id=l.decided_by),'dat',l.decided_at) order by l.created_at)
    from public.punch_loc l where l.client_id=c and (l.employee_id=me or app_private.punch_loc_may(l.employee_id))),'[]'::jsonb);
end $$;

create or replace function public.punch_loc_delete(pl uuid, reason_ text default null) returns void language plpgsql security definer set search_path='' as $$
declare n int;
begin
  if coalesce(app_private.my_role(),'') not in ('admin','hr') then raise exception 'Only Admin or HR'; end if;
  if length(btrim(coalesce(reason_,'')))<3 then raise exception 'Write a short reason for deleting this place'; end if;
  delete from public.punch_loc x where x.id=pl and x.client_id=app_private.my_client();
  get diagnostics n=row_count;
  if n=0 then raise exception 'Not found'; end if;
end $$;
revoke all on function public.punch_loc_delete(uuid,text) from public, anon;
grant execute on function public.punch_loc_delete(uuid,text) to authenticated;
