-- Who is Admin and who is HR in the caller's own company, by their real active logins (employee numbers only).
-- The app uses it for notices and approvals "to HR": the HR login, and when there is none, the Admin.
-- Applied to the live database on 2026-12-01. Safe to run again. No data is changed.
create or replace function public.org_people() returns jsonb
language sql stable security definer set search_path = '' as $$
  with p as (
    select e.num_id as n, pr.role::text as r from public.profiles pr join public.employees e on e.id = pr.employee_id
     where pr.client_id = app_private.my_client() and pr.active and pr.role::text in ('admin','hr') and e.num_id is not null
       and coalesce(e.active, true))
  select jsonb_build_object(
    'admins', coalesce((select jsonb_agg(n order by n) from p where r = 'admin'), '[]'::jsonb),
    'hrs', coalesce((select jsonb_agg(n order by n) from p where r = 'hr'), '[]'::jsonb))
$$;
revoke all on function public.org_people() from public, anon;
grant execute on function public.org_people() to authenticated;
