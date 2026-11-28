-- Same speed fix as app_store, for reading attendance at login. Who may read what does not change.
-- is_my_report depends on the row, so it stays per row (HR and Admin never reach it).
-- Safe to run again. No data is changed.
alter policy attendance_read on public.attendance
  using ((client_id = (select app_private.my_client())
          and (employee_id = (select app_private.my_employee()) or (select app_private.is_hr()) or app_private.is_my_report(employee_id)))
         or (select app_private.is_platform()));
