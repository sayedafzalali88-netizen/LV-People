-- Free trial flow (needs free_trial.sql). A trial client does NOT start with a quotation:
--   Enquiry > demo > plan Free trial > Onboarding: register the company (no quotation) > short Trial Agreement > 8 setup steps
--   > Setup complete (trial days start) > during the trial a quotation can be made > accepted + advance > Make Paid (Active).
-- Paid clients keep the old flow (quotation first). Safe to run again. No data is changed.

-- 1. register the company of a trial client without a quotation
create or replace function public.enquiry_make_live_trial(p_enquiry uuid, p_code text, p_name text, p_limit int, p_modules text[], p_admin_name text, p_admin_code text, p_admin_mobile text, p_password text) returns uuid
language plpgsql security definer set search_path = '' as $function$
declare e record; cid uuid;
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can register the company'; end if;
  select * into e from public.enquiries where id = p_enquiry for update;
  if e.id is null then raise exception 'Enquiry not found'; end if;
  if e.track <> 'trial' then raise exception 'This enquiry is not on a free trial'; end if;
  if e.client_id is not null then raise exception 'The company is already registered'; end if;
  if e.status = 'lost' then raise exception 'This enquiry is lost'; end if;
  if nullif(trim(coalesce(p_name, '')), '') is null then raise exception 'Write the company name'; end if;
  if p_limit is null or p_limit < 1 then raise exception 'Write the employee limit'; end if;
  if p_modules is null or cardinality(p_modules) = 0 then raise exception 'Choose at least one module'; end if;
  cid := public.platform_create_client(p_code, trim(p_name), p_limit, p_modules, p_admin_name, p_admin_code, p_admin_mobile, p_password);
  perform public.platform_update_client(cid, 'trial', p_limit, p_modules);
  update public.clients set trial_days = e.trial_days where id = cid;
  update public.enquiries set status = 'live', client_id = cid where id = p_enquiry;
  insert into public.enquiry_steps (enquiry_id, key, done_by, note) values (p_enquiry, 'live', app_private.who(), 'code ' || lower(trim(p_code)) || ', trial, no quotation') on conflict (enquiry_id, key) do nothing;
  return cid;
end $function$;

-- 2. steps: a trial enquiry needs no accepted quotation; new step trial_agreement (platform admin)
create or replace function public.onboarding_step(p_enquiry uuid, p_key text, p_done boolean, p_note text default null) returns void language plpgsql security definer set search_path = '' as $function$
declare e record;
begin
  if not app_private.is_plat_staff() then raise exception 'Not allowed'; end if;
  if p_key not in ('agreement_sent','form_sent','checklist_sent','agreement_signed','form_received','advance','trial_agreement','s_modules','s_kpi','s_org','s_emps','s_rights','s_shifts','s_training','s_login') then raise exception 'Unknown step'; end if;
  if p_key in ('agreement_signed','advance','trial_agreement') and not app_private.is_platform() then raise exception 'Only the platform admin can tick this step'; end if;
  select * into e from public.enquiries where id = p_enquiry for update;
  if e.id is null then raise exception 'Enquiry not found'; end if;
  if e.track = 'trial' then
    if e.client_id is null then raise exception 'Register the company first'; end if;
  elsif not exists (select 1 from public.quotations where enquiry_id = p_enquiry and status = 'accepted') then raise exception 'There is no accepted quotation for this enquiry'; end if;
  if p_key = 'agreement_signed' and not p_done and e.status = 'live' then raise exception 'The client is already live'; end if;
  if p_done then
    insert into public.enquiry_steps (enquiry_id, key, done_by, note) values (p_enquiry, p_key, app_private.who(), nullif(trim(p_note), ''))
    on conflict (enquiry_id, key) do update set done_at = now(), done_by = excluded.done_by, note = excluded.note;
    if p_key = 'agreement_signed' and e.status = 'accepted' then update public.enquiries set status = 'signed' where id = p_enquiry; end if;
  else
    delete from public.enquiry_steps where enquiry_id = p_enquiry and key = p_key;
    if p_key = 'agreement_signed' and e.status = 'signed' then update public.enquiries set status = 'accepted' where id = p_enquiry; end if;
  end if;
end $function$;

-- 3. a quotation can be made for a trial client that is already registered; accepting it keeps the enquiry 'live'
create or replace function public.quotation_create(p_enquiry uuid, p_data jsonb) returns uuid language plpgsql security definer set search_path = '' as $function$
declare e record; rid uuid; who text;
begin
  if not app_private.is_plat_staff() then raise exception 'Not allowed'; end if;
  select * into e from public.enquiries where id = p_enquiry;
  if e.id is null then raise exception 'Enquiry not found'; end if;
  if e.status = 'lost' or (e.status = 'live' and e.track <> 'trial') then raise exception 'A quotation cannot be made for this enquiry now'; end if;
  if e.track = 'trial' and e.client_id is null then raise exception 'A free trial client gets the quotation after the company is registered, during the trial'; end if;
  if exists (select 1 from public.quotations where enquiry_id = p_enquiry and status in ('draft','sent','accepted')) then raise exception 'This enquiry already has a quotation. Open it, or revise it.'; end if;
  perform app_private.quote_check(p_data);
  select coalesce((select name from public.platform_sales where user_id = (select auth.uid())), (select email from auth.users where id = (select auth.uid()))) into who;
  insert into public.quotations (enquiry_id, rev, no, data, created_by)
  values (p_enquiry, coalesce((select max(rev) from public.quotations where enquiry_id = p_enquiry), 0) + 1, 'QT-' || lpad(e.no::text, 4, '0') || '-R' || (coalesce((select max(rev) from public.quotations where enquiry_id = p_enquiry), 0) + 1), p_data, who)
  returning id into rid;
  return rid;
end $function$;

create or replace function public.quotation_accept(p_id uuid) returns void language plpgsql security definer set search_path = '' as $function$
declare q record; who text;
begin
  if not app_private.is_plat_staff() then raise exception 'Not allowed'; end if;
  select coalesce((select name from public.platform_sales where user_id = (select auth.uid())), (select email from auth.users where id = (select auth.uid()))) into who;
  update public.quotations set status = 'accepted', accepted_at = now(), accepted_by = who where id = p_id and status = 'sent' returning * into q;
  if q.id is null then raise exception 'Only a sent quotation can be accepted'; end if;
  update public.enquiries set status = 'accepted' where id = q.enquiry_id and status <> 'live';
end $function$;

create or replace function public.quotation_send(p_id uuid) returns void language plpgsql security definer set search_path = '' as $function$
declare q record;
begin
  if not app_private.is_plat_staff() then raise exception 'Not allowed'; end if;
  update public.quotations set status = 'sent', sent_at = now() where id = p_id and status = 'draft' returning * into q;
  if q.id is null then raise exception 'Only a draft can be marked as sent'; end if;
  update public.enquiries set status = 'quoted' where id = q.enquiry_id and status in ('new','discussion','hold','quoted');
end $function$;

-- 4. Setup complete needs the signed Trial Agreement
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
  select count(*) into n from public.enquiry_steps where enquiry_id = p_enquiry and key in ('s_modules','s_kpi','s_org','s_emps','s_rights','s_shifts','s_training','s_login');
  if n < 8 then raise exception 'All 8 setup steps must be done first (% of 8 done)', n; end if;
  endd := today + coalesce(c.trial_days, e.trial_days);
  update public.clients set trial_start = today, trial_end = endd where id = c.id;
  insert into public.enquiry_steps (enquiry_id, key, done_by, note) values (p_enquiry, 's_trial', app_private.who(), today::text || ' to ' || endd::text) on conflict (enquiry_id, key) do nothing;
  return endd;
end $$;

-- 5. Make Paid: needs the advance AND an accepted quotation; the client takes the employee limit and modules of that quotation
create or replace function public.enquiry_activate(p_enquiry uuid) returns void
language plpgsql security definer set search_path = '' as $function$
declare e record; c record; q record; lim int; mods text[];
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can switch a client to Active'; end if;
  select * into e from public.enquiries where id = p_enquiry for update;
  if e.id is null or e.client_id is null then raise exception 'The client is not created yet'; end if;
  select * into c from public.clients where id = e.client_id;
  lim := c.employee_limit; mods := c.modules;
  if c.status = 'trial' then
    select * into q from public.quotations where enquiry_id = p_enquiry and status = 'accepted';
    if q.id is null then raise exception 'Make the quotation and mark it accepted first'; end if;
    if not exists (select 1 from public.enquiry_steps where enquiry_id = p_enquiry and key = 'advance') then
      raise exception 'Tick "Advance payment received" first: it is needed to make a trial client Paid'; end if;
    lim := ceil((q.data->>'incl')::numeric * (1 + coalesce((q.data->>'hardPct')::numeric, 0) / 100))::int;
    select array_agg(k order by k) into mods from jsonb_each_text(q.data->'mods') as t(k, v) where v = 'true';
  end if;
  perform public.platform_update_client(c.id, 'active', lim, mods);
  insert into public.enquiry_steps (enquiry_id, key, done_by) values (p_enquiry, 's_active', app_private.who()) on conflict (enquiry_id, key) do nothing;
end $function$;

do $$ declare f text; begin
  foreach f in array array['enquiry_make_live_trial(uuid,text,text,int,text[],text,text,text,text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
