-- Free trial, part 1.
--  * An enquiry gets a plan (track): 'paid' from day 1, or a free 'trial' of N days (default 90), and a demo date.
--  * A client made live from a trial enquiry starts in the new status 'trial' with NO dates yet (the setup phase).
--  * "Setup complete" (enquiry_setup_done) starts the trial from that day: trial_start = today, trial_end = today + trial_days.
--    It needs all 8 setup steps ticked. One extension is possible (trial_extend), with a reason.
--  * Making a trial client Active (conversion to Paid) needs the "advance received" step.
-- Clients that already exist (demo, lvsheor, darshanam) are not touched. Locking after the trial ends is part 2.
-- Applied to the live database on 2026-12-02. Safe to run again. No data is deleted.
alter table public.clients add column if not exists trial_start date;
alter table public.clients add column if not exists trial_end date;
alter table public.clients add column if not exists trial_days int;
alter table public.clients add column if not exists trial_extended boolean not null default false;
do $m$ declare cn text; begin
  select c.conname into cn from pg_constraint c where c.conrelid = 'public.clients'::regclass and c.contype = 'c' and pg_get_constraintdef(c.oid) like '%suspended%';
  if cn is not null then execute format('alter table public.clients drop constraint %I', cn); end if;
  alter table public.clients add constraint clients_status_check check (status = any (array['active','test','trial','suspended']));
end $m$;

alter table public.enquiries add column if not exists track text not null default 'paid';
alter table public.enquiries add column if not exists demo_on date;
alter table public.enquiries add column if not exists trial_days int not null default 90;
do $m$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.enquiries'::regclass and conname = 'enquiries_track_check') then
    alter table public.enquiries add constraint enquiries_track_check check (track in ('paid','trial'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.enquiries'::regclass and conname = 'enquiries_trial_days_check') then
    alter table public.enquiries add constraint enquiries_trial_days_check check (trial_days between 7 and 365);
  end if;
end $m$;

create or replace function public.enquiry_set_demo(p_id uuid, p_demo date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app_private.is_plat_staff() then raise exception 'Not allowed'; end if;
  update public.enquiries set demo_on = p_demo where id = p_id;
  if not found then raise exception 'Enquiry not found'; end if;
end $$;

create or replace function public.enquiry_set_track(p_id uuid, p_track text, p_days int) returns void
language plpgsql security definer set search_path = '' as $$
declare e record;
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can choose the plan'; end if;
  if p_track not in ('paid','trial') then raise exception 'Wrong plan'; end if;
  if p_days is null or p_days < 7 or p_days > 365 then raise exception 'The trial days must be between 7 and 365'; end if;
  select * into e from public.enquiries where id = p_id for update;
  if e.id is null then raise exception 'Enquiry not found'; end if;
  if e.client_id is not null then raise exception 'The client is already created; the plan cannot be changed now'; end if;
  update public.enquiries set track = p_track, trial_days = p_days where id = p_id;
end $$;

create or replace function public.enquiry_make_live(p_enquiry uuid, p_code text, p_admin_name text, p_admin_code text, p_admin_mobile text, p_password text) returns uuid
language plpgsql security definer set search_path = '' as $function$
declare e record; q record; cid uuid; lim int; mods text[];
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can make a client live'; end if;
  select * into e from public.enquiries where id = p_enquiry for update;
  if e.id is null then raise exception 'Enquiry not found'; end if;
  if e.client_id is not null then raise exception 'The client is already created'; end if;
  if e.status <> 'signed' then raise exception 'Mark the agreement as signed first'; end if;
  select * into q from public.quotations where enquiry_id = p_enquiry and status = 'accepted';
  if q.id is null then raise exception 'There is no accepted quotation'; end if;
  lim := ceil((q.data->>'incl')::numeric * (1 + coalesce((q.data->>'hardPct')::numeric, 0) / 100))::int;
  select array_agg(k order by k) into mods from jsonb_each_text(q.data->'mods') as t(k, v) where v = 'true';
  cid := public.platform_create_client(p_code, q.data->'client'->>'name', lim, mods, p_admin_name, p_admin_code, p_admin_mobile, p_password);
  perform public.platform_update_client(cid, case when e.track = 'trial' then 'trial' else 'test' end, lim, mods);
  if e.track = 'trial' then update public.clients set trial_days = e.trial_days where id = cid; end if;
  update public.enquiries set status = 'live', client_id = cid where id = p_enquiry;
  insert into public.enquiry_steps (enquiry_id, key, done_by, note) values (p_enquiry, 'live', app_private.who(), 'code ' || lower(trim(p_code)) || ', ' || q.no) on conflict (enquiry_id, key) do nothing;
  return cid;
end $function$;

-- Setup complete: the trial starts today (India date) and runs trial_days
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
  select count(*) into n from public.enquiry_steps where enquiry_id = p_enquiry and key in ('s_modules','s_kpi','s_org','s_emps','s_rights','s_shifts','s_training','s_login');
  if n < 8 then raise exception 'All 8 setup steps must be done first (% of 8 done)', n; end if;
  endd := today + coalesce(c.trial_days, e.trial_days);
  update public.clients set trial_start = today, trial_end = endd where id = c.id;
  insert into public.enquiry_steps (enquiry_id, key, done_by, note) values (p_enquiry, 's_trial', app_private.who(), today::text || ' to ' || endd::text) on conflict (enquiry_id, key) do nothing;
  return endd;
end $$;

-- one extension, with a reason
create or replace function public.trial_extend(p_enquiry uuid, p_days int, p_reason text) returns date
language plpgsql security definer set search_path = '' as $$
declare e record; c record; endd date;
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can extend a trial'; end if;
  if p_days is null or p_days < 1 or p_days > 90 then raise exception 'Choose 1 to 90 days'; end if;
  if nullif(trim(coalesce(p_reason, '')), '') is null then raise exception 'Write the reason'; end if;
  select * into e from public.enquiries where id = p_enquiry for update;
  if e.id is null or e.client_id is null then raise exception 'The client is not created yet'; end if;
  select * into c from public.clients where id = e.client_id for update;
  if c.status <> 'trial' or c.trial_start is null then raise exception 'There is no running trial to extend'; end if;
  if c.trial_extended then raise exception 'The trial was extended once already'; end if;
  endd := c.trial_end + p_days;
  update public.clients set trial_end = endd, trial_extended = true where id = c.id;
  insert into public.enquiry_steps (enquiry_id, key, done_by, note) values (p_enquiry, 's_extend', app_private.who(), p_days || ' days: ' || trim(p_reason)) on conflict (enquiry_id, key) do nothing;
  return endd;
end $$;

-- Make Active: for a trial client this is the change to Paid, and needs the advance
create or replace function public.enquiry_activate(p_enquiry uuid) returns void
language plpgsql security definer set search_path = '' as $function$
declare e record; c record;
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can switch a client to Active'; end if;
  select * into e from public.enquiries where id = p_enquiry for update;
  if e.id is null or e.client_id is null then raise exception 'The client is not created yet'; end if;
  select * into c from public.clients where id = e.client_id;
  if c.status = 'trial' and not exists (select 1 from public.enquiry_steps where enquiry_id = p_enquiry and key = 'advance') then
    raise exception 'Tick "Advance payment received" first: it is needed to make a trial client Paid'; end if;
  perform public.platform_update_client(c.id, 'active', c.employee_limit, c.modules);
  insert into public.enquiry_steps (enquiry_id, key, done_by) values (p_enquiry, 's_active', app_private.who()) on conflict (enquiry_id, key) do nothing;
end $function$;

create or replace function public.platform_update_client(p_id uuid, p_status text, p_limit integer, p_modules text[]) returns void
language plpgsql security definer set search_path = '' as $function$
begin
  if not app_private.is_platform() then raise exception 'Not allowed'; end if;
  if p_status not in ('active','test','trial','suspended') then raise exception 'Wrong status'; end if;
  update public.clients set status = p_status, employee_limit = greatest(1,p_limit), modules = coalesce(p_modules,'{}') where id = p_id;
end $function$;

do $$ declare f text; begin
  foreach f in array array['enquiry_set_demo(uuid,date)','enquiry_set_track(uuid,text,int)','enquiry_setup_done(uuid)','trial_extend(uuid,int,text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- To go back: the new columns can stay unused; the old function bodies are in onboarding.sql and client management scripts.
