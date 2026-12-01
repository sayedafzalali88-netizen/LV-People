-- Read rules, step 1: the audit log, biometric sources and machines, and the Excel import history
-- can be read only by HR / Admin (and the platform). A person can still read his own audit lines,
-- which is needed so that the app can go on saving them.
-- The policy is RESTRICTIVE because store_write (FOR ALL) would otherwise still let employees read.
-- Applied to the live database on 2026-12-01. Safe to run again. No data is changed.
drop policy if exists store_read_private on public.app_store;
create policy store_read_private on public.app_store as restrictive for select to authenticated using (
  store not in ('AUDIT','BIOSRC','BIODEV','IMPORTS')
  or (select app_private.is_hr()) or (select app_private.is_platform())
  or (store = 'AUDIT' and data->>'by' = (select app_private.my_num())::text));

-- To go back to the old behaviour:
-- drop policy if exists store_read_private on public.app_store;
