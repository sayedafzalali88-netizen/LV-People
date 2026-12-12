-- Client portal (Dec 2026): logins for the client's own people (Client Admin, Site Head).
-- A portal login is NOT in public.profiles, so app_private.my_client() is null for it and every ERP table stays closed to it
-- (all ERP policies need client_id = my_client()). It reads its data only through the client-portal edge function,
-- which gives it its own client's sites and nothing else.

create table if not exists public.portal_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  cl int not null,                         -- the client record of Running Sites (CLCLI id)
  name text not null,
  mobile text not null,
  role text not null check (role in ('admin','site')),
  sites int[] not null default '{}',       -- Site Head: the sites; Client Admin: all (empty)
  bills boolean not null default false,
  active boolean not null default true,
  must_change boolean not null default true,
  login_code text not null,
  created_by uuid,
  created_at timestamptz not null default now(),
  last_login timestamptz
);
create index if not exists portal_users_cl on public.portal_users (client_id, cl);
alter table public.portal_users enable row level security;
-- nobody reads or writes the table directly; the functions below do it after their own checks
revoke all on public.portal_users from anon, authenticated;

create table if not exists public.portal_requests (
  id bigserial primary key,
  client_id uuid not null references public.clients(id) on delete cascade,
  cl int not null,
  site int,
  kind text not null check (kind in ('replace','extra','late','other')),
  text text not null,
  by_user uuid,
  by_name text not null,
  created_at timestamptz not null default now(),
  status text not null default 'New',
  ticket int,
  ticket_no text,
  reply text,
  rating int check (rating between 1 and 5),
  rating_note text,
  rated_at timestamptz,
  rating_synced boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists portal_requests_cl on public.portal_requests (client_id, cl);
alter table public.portal_requests enable row level security;
revoke all on public.portal_requests from anon, authenticated;

-- the client record of Running Sites
create or replace function app_private.portal_cli(p_client uuid, p_cl int) returns jsonb
language sql stable security definer set search_path = '' as $$
  select data from public.app_store where client_id = p_client and store = 'CLCLI' and key = 'id:' || p_cl $$;

-- Admin, HR, or the field officer of that client (or of that site) of the ERP
create or replace function app_private.portal_fo(p_cl int, p_site int) returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.my_client() is not null and (coalesce(app_private.is_hr(), false) or exists (
    select 1 from public.app_store a where a.client_id = app_private.my_client() and a.store = 'CLCLI' and a.key = 'id:' || p_cl
      and ((a.data->>'fo') = app_private.my_num()::text
        or (p_site is not null and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(a.data->'sl') = 'array' then a.data->'sl' else '[]'::jsonb end) s
              where (s->>'id') = p_site::text and (s->>'fo') = app_private.my_num()::text))))) $$;

-- who manages the portal logins of a client: Admin, HR, or the client's field officer
create or replace function app_private.portal_can(p_cl int) returns boolean
language sql stable security definer set search_path = '' as $$ select app_private.portal_fo(p_cl, null) $$;

-- the portal login of the person signed in (active, company not closed)
create or replace function app_private.portal_me() returns public.portal_users
language sql stable security definer set search_path = '' as $$
  select u.* from public.portal_users u join public.clients c on c.id = u.client_id
   where u.user_id = (select auth.uid()) and u.active and c.status <> 'suspended' $$;

create or replace function public.portal_user_add(p_cl int, p_code text, p_name text, p_mobile text, p_role text, p_sites int[], p_bills boolean, p_password text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare cl record; cli jsonb; uid uuid; em text; lc text;
begin
  if not app_private.portal_can(p_cl) then raise exception 'Not allowed'; end if;
  cli := app_private.portal_cli(app_private.my_client(), p_cl);
  if cli is null then raise exception 'Client not found'; end if;
  if coalesce(p_code,'') !~ '^[A-Z0-9]{1,6}$' then raise exception 'The short code of the client must be 1 to 6 letters or digits'; end if;
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Name is needed'; end if;
  if coalesce(p_mobile,'') !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a 10 digit mobile number'; end if;
  if p_role not in ('admin','site') then raise exception 'Wrong role'; end if;
  if p_role = 'site' and coalesce(array_length(p_sites,1),0) = 0 then raise exception 'Choose the site of the Site Head'; end if;
  if length(coalesce(p_password,'')) < 8 then raise exception 'Password must have at least 8 characters'; end if;
  select * into cl from public.clients where id = app_private.my_client();
  lc := p_code || '-' || p_mobile;
  em := lower(lc) || '.' || cl.code || '@login.example.com';
  if exists (select 1 from auth.users where email = em) then raise exception 'This mobile already has a login for this client'; end if;
  uid := gen_random_uuid();
  insert into auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change,email_change_token_new,email_change_token_current,phone_change,phone_change_token,reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',em,extensions.crypt(p_password,extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}','{}',now(),now(),'','','','','','','','');
  insert into auth.identities (id,user_id,provider_id,identity_data,provider,last_sign_in_at,created_at,updated_at)
  values (gen_random_uuid(),uid,uid::text,jsonb_build_object('sub',uid::text,'email',em,'email_verified',true),'email',now(),now(),now());
  insert into public.portal_users (user_id,client_id,cl,name,mobile,role,sites,bills,login_code,created_by)
  values (uid,cl.id,p_cl,trim(p_name),p_mobile,p_role,case when p_role = 'admin' then '{}' else p_sites end,coalesce(p_bills,false),lc,(select auth.uid()));
  insert into public.audit_log (client_id,user_id,module,action,subject,detail) values (cl.id,(select auth.uid()),'Client portal','Login created',lc,p_role);
  return uid;
end $$;

create or replace function public.portal_user_set(p_user uuid, p_name text, p_role text, p_sites int[], p_bills boolean, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare u record;
begin
  select * into u from public.portal_users where user_id = p_user;
  if u.user_id is null or u.client_id is distinct from app_private.my_client() or not app_private.portal_can(u.cl) then raise exception 'Not allowed'; end if;
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Name is needed'; end if;
  if p_role not in ('admin','site') then raise exception 'Wrong role'; end if;
  if p_role = 'site' and coalesce(array_length(p_sites,1),0) = 0 then raise exception 'Choose the site of the Site Head'; end if;
  update public.portal_users set name = trim(p_name), role = p_role, sites = case when p_role = 'admin' then '{}' else p_sites end,
    bills = coalesce(p_bills,false), active = coalesce(p_active,true) where user_id = p_user;
  insert into public.audit_log (client_id,user_id,module,action,subject,detail) values (u.client_id,(select auth.uid()),'Client portal','Login changed',u.login_code,p_role||' '||coalesce(p_active,true));
end $$;

create or replace function public.portal_user_password(p_user uuid, p_password text)
returns void language plpgsql security definer set search_path = '' as $$
declare u record;
begin
  select * into u from public.portal_users where user_id = p_user;
  if u.user_id is null or u.client_id is distinct from app_private.my_client() or not app_private.portal_can(u.cl) then raise exception 'Not allowed'; end if;
  if length(coalesce(p_password,'')) < 8 then raise exception 'Password must have at least 8 characters'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now() where id = p_user;
  update public.portal_users set must_change = true where user_id = p_user;
  insert into public.audit_log (client_id,user_id,module,action,subject,detail) values (u.client_id,(select auth.uid()),'Client portal','Password reset',u.login_code,'');
end $$;

create or replace function public.portal_users_list(p_cl int)
returns table (user_id uuid, name text, mobile text, role text, sites int[], bills boolean, active boolean, must_change boolean, login_code text, last_login timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app_private.portal_can(p_cl) then raise exception 'Not allowed'; end if;
  return query select u.user_id,u.name,u.mobile,u.role,u.sites,u.bills,u.active,u.must_change,u.login_code,u.last_login,u.created_at
    from public.portal_users u where u.client_id = app_private.my_client() and u.cl = p_cl order by u.role, u.name;
end $$;

-- the client's own login: who am I (and the time of this sign in)
create or replace function public.portal_me()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u public.portal_users; c record;
begin
  u := app_private.portal_me();
  if u.user_id is null then return null; end if;
  update public.portal_users set last_login = now() where user_id = u.user_id;
  select code, name into c from public.clients where id = u.client_id;
  return jsonb_build_object('name',u.name,'role',u.role,'sites',to_jsonb(u.sites),'bills',u.bills,'cl',u.cl,'must_change',u.must_change,'login',u.login_code,'company',c.name,'company_code',c.code);
end $$;

create or replace function public.portal_password_changed()
returns void language sql security definer set search_path = '' as $$
  update public.portal_users set must_change = false where user_id = (select auth.uid()) and active $$;

-- a Client Admin lets a Site Head of the same client see the bills, or not
create or replace function public.portal_set_bills(p_user uuid, p_on boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.portal_users; u record;
begin
  me := app_private.portal_me();
  select * into u from public.portal_users where user_id = p_user;
  if me.user_id is null or me.role <> 'admin' or u.user_id is null or u.client_id <> me.client_id or u.cl <> me.cl or u.role <> 'site' then raise exception 'Not allowed'; end if;
  update public.portal_users set bills = coalesce(p_on,false) where user_id = p_user;
  insert into public.audit_log (client_id,user_id,module,action,subject,detail) values (u.client_id,me.user_id,'Client portal','Bills shown to site head',u.login_code,coalesce(p_on,false)::text);
end $$;

-- the client raises a request (it becomes a Support Hub ticket in the ERP)
create or replace function public.portal_request_add(p_site int, p_kind text, p_text text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare me public.portal_users; cli jsonb; rid bigint;
begin
  me := app_private.portal_me();
  if me.user_id is null then raise exception 'Not allowed'; end if;
  if p_kind not in ('replace','extra','late','other') then raise exception 'Choose the kind of request'; end if;
  if length(trim(coalesce(p_text,''))) < 3 then raise exception 'Write the request'; end if;
  cli := app_private.portal_cli(me.client_id, me.cl);
  if cli is null then raise exception 'Client not found'; end if;
  if p_site is null or not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(cli->'sl') = 'array' then cli->'sl' else '[]'::jsonb end) s where (s->>'id') = p_site::text) then raise exception 'Choose the site'; end if;
  if me.role = 'site' and not (p_site = any(me.sites)) then raise exception 'Not your site'; end if;
  if (select count(*) from public.portal_requests where by_user = me.user_id and created_at > now() - interval '1 day') >= 20 then raise exception 'Too many requests today'; end if;
  insert into public.portal_requests (client_id,cl,site,kind,text,by_user,by_name) values (me.client_id,me.cl,p_site,p_kind,left(trim(p_text),1000),me.user_id,me.name) returning id into rid;
  return rid;
end $$;

-- the client rates a request after it is solved
create or replace function public.portal_request_rate(p_id bigint, p_rating int, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.portal_users; r record;
begin
  me := app_private.portal_me();
  select * into r from public.portal_requests where id = p_id;
  if me.user_id is null or r.id is null or r.client_id <> me.client_id or r.cl <> me.cl or (me.role = 'site' and not (r.site = any(me.sites))) then raise exception 'Not allowed'; end if;
  if r.status not in ('Resolved','Closed') then raise exception 'You can rate it after it is solved'; end if;
  if r.rating is not null then raise exception 'Already rated'; end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then raise exception 'Give 1 to 5 stars'; end if;
  update public.portal_requests set rating = p_rating, rating_note = left(coalesce(trim(p_note),''),500), rated_at = now(), rating_synced = false, updated_at = now() where id = p_id;
end $$;

-- the ERP side: the requests of the clients I look after (HR: all; a field officer: his clients and sites)
create or replace function public.portal_requests_erp()
returns setof public.portal_requests language sql stable security definer set search_path = '' as $$
  select r.* from public.portal_requests r
   where r.client_id = app_private.my_client() and app_private.portal_fo(r.cl, r.site)
     and (r.ticket is null or r.status not in ('Closed') or not r.rating_synced or r.updated_at > now() - interval '30 days')
   order by r.id $$;

-- the ERP writes back the ticket, its status and the last reply; and marks the rating as taken
create or replace function public.portal_request_sync(p_id bigint, p_ticket int, p_ticket_no text, p_status text, p_reply text, p_rating_synced boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select * into r from public.portal_requests where id = p_id;
  if r.id is null or r.client_id is distinct from app_private.my_client() or not app_private.portal_fo(r.cl, r.site) then raise exception 'Not allowed'; end if;
  if r.ticket is not null and p_ticket is distinct from r.ticket then raise exception 'This request already has a ticket'; end if;
  update public.portal_requests set ticket = p_ticket, ticket_no = left(coalesce(p_ticket_no, r.ticket_no),40), status = left(coalesce(p_status, r.status),40),
    reply = left(coalesce(p_reply, r.reply),1000), rating_synced = coalesce(p_rating_synced, r.rating_synced), updated_at = now() where id = p_id;
end $$;

revoke execute on function public.portal_user_add(int,text,text,text,text,int[],boolean,text), public.portal_user_set(uuid,text,text,int[],boolean,boolean),
  public.portal_user_password(uuid,text), public.portal_users_list(int), public.portal_me(), public.portal_password_changed(), public.portal_set_bills(uuid,boolean),
  public.portal_request_add(int,text,text), public.portal_request_rate(bigint,int,text), public.portal_requests_erp(), public.portal_request_sync(bigint,int,text,text,text,boolean) from public, anon;
grant execute on function public.portal_user_add(int,text,text,text,text,int[],boolean,text), public.portal_user_set(uuid,text,text,int[],boolean,boolean),
  public.portal_user_password(uuid,text), public.portal_users_list(int), public.portal_me(), public.portal_password_changed(), public.portal_set_bills(uuid,boolean),
  public.portal_request_add(int,text,text), public.portal_request_rate(bigint,int,text), public.portal_requests_erp(), public.portal_request_sync(bigint,int,text,text,text,boolean) to authenticated;
revoke execute on function app_private.portal_cli(uuid,int), app_private.portal_fo(int,int), app_private.portal_can(int), app_private.portal_me() from public, anon;
