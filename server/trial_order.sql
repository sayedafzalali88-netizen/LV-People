-- Free trial: new order (needs trial_flow.sql). Decided 2026-12-02.
--   Enquiry (company details, modules, employee limit) > send Trial Agreement, Onboarding form, Requirement list
--   > signed agreement + filled form and documents received > CREATE THE ADMIN ID > KPI pack (and modules) > mail the login to the client
--   > setup steps in the client's login > Setup complete (trial starts) > quotation during the trial > Make Paid.
-- Changes: (1) the document steps can be ticked before the company is registered; (2) the Admin ID can be created only after the signed trial
-- agreement and the filled form are ticked; (3) new step creds_sent ("Admin ID and password mailed to the client"), needs the KPI pack and modules
-- steps first; (4) Setup complete needs creds_sent. Safe to run again. No data is changed.

-- 1. steps
create or replace function public.onboarding_step(p_enquiry uuid, p_key text, p_done boolean, p_note text default null) returns void language plpgsql security definer set search_path = '' as $function$
declare e record;
begin
  if not app_private.is_plat_staff() then raise exception 'Not allowed'; end if;
  if p_key not in ('agreement_sent','form_sent','checklist_sent','agreement_signed','form_received','advance','trial_agreement','creds_sent','s_modules','s_kpi','s_org','s_emps','s_rights','s_shifts','s_training','s_login') then raise exception 'Unknown step'; end if;
  if p_key in ('agreement_signed','advance','trial_agreement') and not app_private.is_platform() then raise exception 'Only the platform admin can tick this step'; end if;
  select * into e from public.enquiries where id = p_enquiry for update;
  if e.id is null then raise exception 'Enquiry not found'; end if;
  if e.track = 'trial' then
    if e.client_id is null and p_key not in ('agreement_sent','form_sent','checklist_sent','trial_agreement','form_received') then raise exception 'Create the Admin ID first'; end if;
  elsif not exists (select 1 from public.quotations where enquiry_id = p_enquiry and status = 'accepted') then raise exception 'There is no accepted quotation for this enquiry'; end if;
  if p_key = 'agreement_signed' and not p_done and e.status = 'live' then raise exception 'The client is already live'; end if;
  if p_key = 'creds_sent' and p_done and (select count(*) from public.enquiry_steps where enquiry_id = p_enquiry and key in ('s_modules','s_kpi')) < 2 then
    raise exception 'Tick "Modules assigned" and "KPI pack built" first'; end if;
  if p_done then
    insert into public.enquiry_steps (enquiry_id, key, done_by, note) values (p_enquiry, p_key, app_private.who(), nullif(trim(p_note), ''))
    on conflict (enquiry_id, key) do update set done_at = now(), done_by = excluded.done_by, note = excluded.note;
    if p_key = 'agreement_signed' and e.status = 'accepted' then update public.enquiries set status = 'signed' where id = p_enquiry; end if;
  else
    delete from public.enquiry_steps where enquiry_id = p_enquiry and key = p_key;
    if p_key = 'agreement_signed' and e.status = 'signed' then update public.enquiries set status = 'accepted' where id = p_enquiry; end if;
  end if;
end $function$;

-- 2. the Admin ID (company) can be created only after the signed trial agreement and the filled form are ticked
create or replace function public.enquiry_make_live_trial(p_enquiry uuid, p_code text, p_name text, p_limit int, p_modules text[], p_admin_name text, p_admin_code text, p_admin_mobile text, p_password text) returns uuid
language plpgsql security definer set search_path = '' as $function$
declare e record; cid uuid;
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can create the Admin ID'; end if;
  select * into e from public.enquiries where id = p_enquiry for update;
  if e.id is null then raise exception 'Enquiry not found'; end if;
  if e.track <> 'trial' then raise exception 'This enquiry is not on a free trial'; end if;
  if e.client_id is not null then raise exception 'The Admin ID is already created'; end if;
  if e.status = 'lost' then raise exception 'This enquiry is lost'; end if;
  if (select count(*) from public.enquiry_steps where enquiry_id = p_enquiry and key in ('trial_agreement','form_received')) < 2 then
    raise exception 'Tick "Signed trial agreement received" and "Filled form and documents received" first'; end if;
  if nullif(trim(coalesce(p_name, '')), '') is null then raise exception 'Write the company name'; end if;
  if p_limit is null or p_limit < 1 then raise exception 'Write the employee limit'; end if;
  if p_modules is null or cardinality(p_modules) = 0 then raise exception 'Choose at least one module'; end if;
  cid := public.platform_create_client(p_code, trim(p_name), p_limit, p_modules, p_admin_name, p_admin_code, p_admin_mobile, p_password);
  perform public.platform_update_client(cid, 'trial', p_limit, p_modules);
  update public.clients set trial_days = e.trial_days where id = cid;
  update public.enquiries set status = 'live', client_id = cid where id = p_enquiry;
  insert into public.enquiry_steps (enquiry_id, key, done_by, note) values (p_enquiry, 'live', app_private.who(), 'code ' || lower(trim(p_code)) || ', admin ' || trim(p_admin_code)) on conflict (enquiry_id, key) do nothing;
  return cid;
end $function$;

-- 3. Setup complete also needs the login mailed to the client
create or replace function public.enquiry_setup_done(p_enquiry uuid) returns date
language plpgsql security definer set search_path = '' as $$
declare e record; c record; today date := (now() at time zone 'Asia/Kolkata')::date; n int; endd date;
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can complete the setup'; end if;
  select * into e from public.enquiries where id = p_enquiry for update;
  if e.id is null or e.client_id is null then raise exception 'The client is not created yet'; end if;
  select * into c from public.clients where id = e.client_id for update;
  if c.status <> 'trial' then raise exception 'This client is not on a free trial'; end if;
  if c.trial_start is not null then raise exception 'The trial has already started'; end if;
  if not exists (select 1 from public.enquiry_steps where enquiry_id = p_enquiry and key = 'trial_agreement') then raise exception 'Tick "Signed trial agreement received" first'; end if;
  if not exists (select 1 from public.enquiry_steps where enquiry_id = p_enquiry and key = 'creds_sent') then raise exception 'Tick "Admin ID and password mailed to the client" first'; end if;
  select count(*) into n from public.enquiry_steps where enquiry_id = p_enquiry and key in ('s_modules','s_kpi','s_org','s_emps','s_rights','s_shifts','s_training','s_login');
  if n < 8 then raise exception 'All 8 setup steps must be done first (% of 8 done)', n; end if;
  endd := today + coalesce(c.trial_days, e.trial_days);
  update public.clients set trial_start = today, trial_end = endd where id = c.id;
  insert into public.enquiry_steps (enquiry_id, key, done_by, note) values (p_enquiry, 's_trial', app_private.who(), today::text || ' to ' || endd::text) on conflict (enquiry_id, key) do nothing;
  return endd;
end $$;

-- To go back: run trial_flow.sql again (it holds the old bodies of these three functions).
