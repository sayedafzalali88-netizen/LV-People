-- Read rules, step 2: a letter can be read only by the person it is for, the person who issued it,
-- HR / Admin and the platform. The record of automatic warnings (WARNLOG) only by HR / Admin.
-- Needs the app of commit 055b037 or later (automatic warnings run only on Admin / HR).
-- Acknowledgement and the manager's counselling letter go through server functions, so they still work.
-- Applied to the live database on 2026-12-01. Safe to run again. No data is changed.
drop policy if exists store_read_letters on public.app_store;
create policy store_read_letters on public.app_store as restrictive for select to authenticated using (
  store not in ('LETTERS','WARNLOG') or (select app_private.is_hr()) or (select app_private.is_platform())
  or (store = 'LETTERS' and (data->>'emp' = (select app_private.my_num())::text or data->>'by' = (select app_private.my_num())::text)));

-- To go back to the old behaviour:
-- drop policy if exists store_read_letters on public.app_store;
