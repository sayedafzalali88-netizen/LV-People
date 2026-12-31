/* Employee updates the own profile and documents, HR approves (app/profupd.js) */
alter table public.employee_private add column if not exists address jsonb not null default '{}'::jsonb;
do $m$ declare d text; begin
  select pg_get_functiondef('app_private.emp_store(text)'::regprocedure) into d;
  if position('''PCR''' in d)=0 then execute replace(d, '''OPINT''])', '''OPINT'',''PCR''])'); end if;
end $m$;
create or replace function app_private.my_file(p text) returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from public.app_store a where a.client_id = app_private.my_client() and a.store in ('PCR','EDOC','KYC')
    and (a.data->>'emp' = app_private.my_num()::text or (a.store = 'KYC' and a.key = 'k:' || app_private.my_num()::text))
    and position(p in a.data::text) > 0) $f$;
revoke all on function app_private.my_file(text) from public, anon; grant execute on function app_private.my_file(text) to authenticated;
create policy store_read_pcr on public.app_store as restrictive for select to authenticated using (
  store <> all (array['PCR','EDOC']) or (select app_private.is_hr()) or (select app_private.is_platform()) or data->>'emp' = ((select app_private.my_num()))::text);
create policy files_private_read on storage.objects as restrictive for select to authenticated using (
  bucket_id <> 'files' or coalesce((storage.foldername(name))[2],'') <> all (array['PCR','EDOC','KYC']) or (select app_private.is_hr()) or (select app_private.is_platform())
  or owner_id = (select auth.uid())::text or app_private.my_file(name)
  or ((storage.foldername(name))[2] = 'KYC' and (select app_private.ap_can_mod('workforce', array['manage'], ''))));
create or replace function app_private.pcr_guard() returns trigger language plpgsql security definer set search_path to '' as $f$
declare me text := app_private.my_num()::text; n jsonb := new.data; o jsonb;
begin
  if (select auth.uid()) is null or app_private.is_hr() or app_private.is_platform() then return new; end if;
  if me is null or n->>'emp' is distinct from me or new.key <> 'id:' || coalesce(n->>'id','') then raise exception 'You can send a request only for yourself'; end if;
  if tg_op = 'UPDATE' then
    if old.store <> new.store or old.key <> new.key or old.client_id <> new.client_id then raise exception 'Not allowed'; end if;
    o := old.data;
  else select a.data into o from public.app_store a where a.client_id = new.client_id and a.store = new.store and a.key = new.key; end if;
  if o is null then
    if n->>'status' is distinct from 'Pending Approval' or coalesce(n->>'apprBy','') <> '' then raise exception 'A new request must wait for approval'; end if;
    if coalesce(n->>'kind','') <> all (array['contact','emerg','edu','bank','ident','name','doc']) then raise exception 'Not allowed'; end if;
    return new;
  end if;
  if o = n then return new; end if;
  raise exception 'A sent request cannot be changed';
end $f$;
create trigger pcr_guard before insert or update on public.app_store for each row when (new.store = 'PCR') execute function app_private.pcr_guard();
