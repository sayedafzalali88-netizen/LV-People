-- The highest record id and task number of the caller's own company. The app uses them so that a new record
-- never reuses a number, also when the person cannot read every record. Only two numbers are returned.
-- Applied to the live database on 2026-12-01. Safe to run again. No data is changed.
create or replace function public.next_floor() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'max_id', coalesce((select max((a.data->>'id')::bigint) from public.app_store a
       where a.client_id = app_private.my_client() and a.store <> 'AUDIT' and a.data->>'id' ~ '^\d{1,14}$' and (a.data->>'id')::bigint < 1000000000000000), 0),
    'max_task', coalesce((select max(substring(a.data->>'no' from '\d+$')::bigint) from public.app_store a
       where a.client_id = app_private.my_client() and a.store = 'TASKS' and a.data->>'no' ~ '\d{1,12}$'), 0))
$$;
revoke all on function public.next_floor() from public, anon;
grant execute on function public.next_floor() to authenticated;
