-- Read rules, step 3 (A1): KYC status, saved KPI scores and ratings, salary holds.
--  KYC: own, HR / Admin, or a profile that manages Workforce.
--  Scores (KSNAP, KFS, MRATE, DSCORE): own, the people below me (all levels), the one who gave the rating,
--    HR / Admin, or a Performance profile.
--  Salary hold (SHOLD): own, the one who held it, the Accounts role, HR / Admin, or a Payroll profile.
--  HOLD (list of held people per month): Accounts role, HR / Admin, Payroll profile. HOLDREL: also own.
-- Needs the app that makes salary holds only on Admin / HR.
-- Applied to the live database on 2026-12-01. Safe to run again. No data is changed.
create or replace function app_private.my_below_nums() returns text[]
language sql stable security definer set search_path = '' as $$
  with recursive t as (
    select e.id, e.num_id from public.employees e
     where e.client_id = app_private.my_client() and (e.manager_id = app_private.my_employee() or e.functional_manager_id = app_private.my_employee())
    union
    select e.id, e.num_id from public.employees e join t on (e.manager_id = t.id or e.functional_manager_id = t.id)
     where e.client_id = app_private.my_client())
  select coalesce(array_agg(num_id::text), '{}') from t where num_id is not null
$$;
create or replace function app_private.is_accounts() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_store a, jsonb_array_elements(coalesce(a.data->'maps', '[]'::jsonb)) m
    where a.client_id = app_private.my_client() and a.store = 'ROLES' and a.data->>'id' = 'ROL-006' and m->>'holder' = app_private.my_num()::text)
$$;
revoke all on function app_private.my_below_nums() from public, anon;
revoke all on function app_private.is_accounts() from public, anon;
grant execute on function app_private.my_below_nums() to authenticated;
grant execute on function app_private.is_accounts() to authenticated;

drop policy if exists store_read_step3 on public.app_store;
create policy store_read_step3 on public.app_store as restrictive for select to authenticated using (
  store not in ('KYC','KSNAP','KFS','MRATE','DSCORE','SHOLD','HOLD','HOLDREL')
  or (select app_private.is_hr()) or (select app_private.is_platform())
  or (store = 'KYC' and (split_part(substr(key,3),'|',1) = (select app_private.my_num())::text
        or (select app_private.ap_can_mod('workforce', array['manage'], ''))))
  or (store in ('KSNAP','KFS','MRATE','DSCORE') and (split_part(substr(key,3),'|',1) = (select app_private.my_num())::text
        or split_part(substr(key,3),'|',1) = any ((select app_private.my_below_nums())::text[])
        or data->>'by' = (select app_private.my_num())::text
        or (select app_private.ap_can_mod('pms', array[]::text[], 'VAE'))))
  or (store in ('SHOLD','HOLD','HOLDREL') and ((select app_private.is_accounts())
        or (select app_private.ap_can_mod('payroll', array['process','approve','settle'], 'V'))))
  or (store = 'SHOLD' and (data->>'emp' = (select app_private.my_num())::text or data->>'heldBy' = (select app_private.my_num())::text))
  or (store = 'HOLDREL' and split_part(substr(key,3),'|',2) = (select app_private.my_num())::text));

-- To go back to the old behaviour:
-- drop policy if exists store_read_step3 on public.app_store;
