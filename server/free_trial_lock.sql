-- Free trial, part 2: what happens when the trial ends (needs free_trial.sql first).
--  * The day after trial_end (India date) the client is READ ONLY: everybody can sign in, read and download, but nothing can be
--    added, changed or deleted (a trigger on every table that holds the client's data; it also stops the functions such as punch).
--    Not stopped: the platform admin, the server's own jobs (no login), the access log (audit_log) and the profiles table (so a
--    password can still be changed).
--  * More than 15 days after trial_end the client is CLOSED: app_private.my_client() gives nothing, so no data can be read.
--  * Extending the trial (trial_extend) or making the client Paid (status active) lifts both at once.
-- Clients that are not in 'trial' status (demo, lvsheor, darshanam) are never affected.
-- APPLIED live 2026-12-02. Safe to run again. No data is deleted.
create or replace function app_private.my_client() returns uuid
language sql stable security definer set search_path to '' as $$
  select p.client_id from public.profiles p join public.clients c on c.id = p.client_id
   where p.user_id = (select auth.uid()) and p.active and c.status <> 'suspended'
     and not (c.status = 'trial' and c.trial_end is not null and (now() at time zone 'Asia/Kolkata')::date > c.trial_end + 15)
$$;

create or replace function app_private.ro_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c uuid; st text; te date;
begin
  if (select auth.uid()) is null or app_private.is_platform() then return coalesce(new, old); end if;
  if tg_op = 'DELETE' then c := old.client_id; else c := new.client_id; end if;
  if c is null then return coalesce(new, old); end if;
  select status, trial_end into st, te from public.clients where id = c;
  if st = 'trial' and te is not null and (now() at time zone 'Asia/Kolkata')::date > te then
    raise exception 'Your free trial has ended: the account is read only. Please talk to the LV team to continue.';
  end if;
  return coalesce(new, old);
end $$;
revoke all on function app_private.ro_guard() from public, anon, authenticated;

do $m$ declare t text; begin
  for t in select c.table_name from information_schema.columns c join information_schema.tables x on x.table_schema = c.table_schema and x.table_name = c.table_name
            where c.table_schema = 'public' and c.column_name = 'client_id' and x.table_type = 'BASE TABLE'
              and c.table_name not in ('audit_log','profiles','enquiries','client_kpi_pack') and c.table_name not like 'cleanup_backup%' loop
    execute format('drop trigger if exists ro_guard on public.%I', t);
    execute format('create trigger ro_guard before insert or update or delete on public.%I for each row execute function app_private.ro_guard()', t);
  end loop;
end $m$;

-- To go back: drop the triggers (drop trigger ro_guard on each table) and restore my_client() without the trial line.

