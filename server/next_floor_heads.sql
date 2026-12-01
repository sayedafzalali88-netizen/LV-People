-- next_floor also tells the highest number used for each prefix (ADV-, EXA-, RSG-, WFI- ...), so that
-- request numbers do not repeat. Only prefixes and numbers are returned.
-- Applied to the live database on 2026-12-01. Safe to run again. No data is changed.
create or replace function public.next_floor() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'max_id', coalesce((select max((a.data->>'id')::bigint) from public.app_store a
       where a.client_id = app_private.my_client() and a.store <> 'AUDIT' and a.data->>'id' ~ '^\d{1,14}$' and (a.data->>'id')::bigint < 1000000000000000), 0),
    'max_task', coalesce((select max(substring(a.data->>'no' from '\d+$')::bigint) from public.app_store a
       where a.client_id = app_private.my_client() and a.store = 'TASKS' and a.data->>'no' ~ '\d{1,12}$'), 0),
    'heads', coalesce((select jsonb_object_agg(h, m) from (
       select regexp_replace(a.data->>'no', '\d+$', '') as h, max(substring(a.data->>'no' from '\d+$')::bigint) as m
         from public.app_store a where a.client_id = app_private.my_client() and a.data->>'no' ~ '(^|\D)\d{1,12}$' and a.store <> 'AUDIT'
        group by 1) q where h <> ''), '{}'::jsonb))
$$;
revoke all on function public.next_floor() from public, anon;
grant execute on function public.next_floor() to authenticated;
