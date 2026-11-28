-- Login failed with "statement timeout": the app_store rules asked "which company / is this HR" again for every row.
-- With (select ...) the answer is worked out once for the whole query. Who may read or write what does not change.
-- Safe to run again. No data is changed.
alter policy store_read on public.app_store
  using (client_id = (select app_private.my_client()) or (select app_private.is_platform()));

alter policy store_write on public.app_store
  using (client_id = (select app_private.my_client()) and ((select app_private.is_hr()) or app_private.emp_store(store)))
  with check (client_id = (select app_private.my_client()) and ((select app_private.is_hr()) or app_private.emp_store(store)));
