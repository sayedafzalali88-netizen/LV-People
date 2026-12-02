-- Support users: people of the Mirror-HR team who look after clients. They are NOT employees of any client.
-- The platform admin creates a support user and maps the user to any number of clients. The support user signs in with the
-- email and password (company code left empty, like a Sales login), chooses one of the mapped clients, and works in it with
-- full Admin rights. Every client can have any number of support users.
--
-- How it works without touching the many existing rules: the rules of the database ask the table "profiles" which client and
-- which role the signed-in person has. A support user has one row there with no employee. "support_enter_client" points that
-- row to the chosen client (role admin) after checking the mapping; taking the mapping away, or making the user inactive,
-- closes the row at once, in the same statement. Nothing else changes.
-- Needs the platform_admins table and app_private.is_platform() (already in the database). Safe to run again. No data is changed.

create table if not exists public.platform_support (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  active boolean not null default true,
  must_change boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.platform_support_clients (
  user_id uuid not null references public.platform_support(user_id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, client_id)
);
alter table public.platform_support enable row level security;
alter table public.platform_support_clients enable row level security;
drop policy if exists ps_read on public.platform_support;
create policy ps_read on public.platform_support for select to authenticated
  using (user_id = (select auth.uid()) or app_private.is_platform());
drop policy if exists psc_read on public.platform_support_clients;
create policy psc_read on public.platform_support_clients for select to authenticated
  using (user_id = (select auth.uid()) or app_private.is_platform());
-- no insert / update / delete policies: only the functions below write

create or replace function app_private.is_support() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.platform_support where user_id = (select auth.uid()) and active) $$;
revoke all on function app_private.is_support() from public, anon;
grant execute on function app_private.is_support() to authenticated;

create or replace function public.platform_create_support(p_name text, p_email text, p_password text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid; em text := lower(trim(coalesce(p_email,'')));
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can do this'; end if;
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Write the name'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email'; end if;
  if length(coalesce(p_password,'')) < 8 then raise exception 'Password must have at least 8 characters'; end if;
  if exists (select 1 from auth.users where email = em) then raise exception 'This email already has a login'; end if;
  uid := gen_random_uuid();
  insert into auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change,email_change_token_new,email_change_token_current,phone_change,phone_change_token,reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',em,extensions.crypt(p_password,extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}','{}',now(),now(),'','','','','','','','');
  insert into auth.identities (id,user_id,provider_id,identity_data,provider,last_sign_in_at,created_at,updated_at)
  values (gen_random_uuid(),uid,uid::text,jsonb_build_object('sub',uid::text,'email',em,'email_verified',true),'email',now(),now(),now());
  insert into public.platform_support (user_id, name, email) values (uid, trim(p_name), em);
  return uid;
end $$;

create or replace function public.platform_set_support_active(p_user uuid, p_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can do this'; end if;
  update public.platform_support set active = p_active where user_id = p_user;
  if not p_active then update public.profiles set active = false where user_id = p_user and employee_id is null; end if;
end $$;

create or replace function public.platform_support_set_clients(p_user uuid, p_clients uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can do this'; end if;
  if not exists (select 1 from public.platform_support where user_id = p_user) then raise exception 'Support user not found'; end if;
  delete from public.platform_support_clients where user_id = p_user and not (client_id = any(coalesce(p_clients, '{}')));
  insert into public.platform_support_clients (user_id, client_id)
    select p_user, c.id from public.clients c where c.id = any(coalesce(p_clients, '{}'))
    on conflict do nothing;
  -- the client the person is inside right now: closed at once when the mapping is gone
  update public.profiles set active = false
   where user_id = p_user and employee_id is null and not (client_id = any(coalesce(p_clients, '{}')));
end $$;

create or replace function public.platform_support_list() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app_private.is_platform() then raise exception 'Only the platform admin can do this'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('user_id', s.user_id, 'name', s.name, 'email', s.email, 'active', s.active, 'must_change', s.must_change,
      'clients', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'code', c.code, 'name', c.name) order by c.name)
                            from public.platform_support_clients m join public.clients c on c.id = m.client_id where m.user_id = s.user_id), '[]'::jsonb))
      order by s.created_at) from public.platform_support s), '[]'::jsonb);
end $$;

create or replace function public.support_my_clients() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app_private.is_support() then raise exception 'Not a support user'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'code', c.code, 'name', c.name, 'status', c.status) order by c.name)
      from public.platform_support_clients m join public.clients c on c.id = m.client_id where m.user_id = (select auth.uid())), '[]'::jsonb);
end $$;

create or replace function public.support_enter_client(p_client uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); s record; code text;
begin
  select * into s from public.platform_support where user_id = uid and active;
  if s.user_id is null then raise exception 'Not a support user'; end if;
  if not exists (select 1 from public.platform_support_clients where user_id = uid and client_id = p_client) then raise exception 'This client is not mapped to you'; end if;
  code := 'SUP-' || upper(substr(replace(uid::text, '-', ''), 1, 6));
  insert into public.profiles (user_id, client_id, employee_id, login_code, role, active, must_change_password)
  values (uid, p_client, null, code, 'admin', true, false)
  on conflict (user_id) do update set client_id = excluded.client_id, employee_id = null, login_code = excluded.login_code, role = 'admin', active = true, must_change_password = false;
  insert into public.audit_log (client_id, user_id, module, action, subject, detail) values (p_client, uid, 'Support', 'Entered', s.name, s.email);
end $$;

create or replace function public.support_leave() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set active = false where user_id = (select auth.uid()) and employee_id is null
    and exists (select 1 from public.platform_support where user_id = (select auth.uid()));
end $$;

create or replace function public.support_password_changed() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.platform_support set must_change = false where user_id = (select auth.uid());
end $$;

-- the names of the support users who look after the signed-in person's own client (for the Platform support desk)
create or replace function public.my_support_names() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c uuid := app_private.my_client();
begin
  if c is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(s.name order by s.name) from public.platform_support_clients m join public.platform_support s on s.user_id = m.user_id
                    where m.client_id = c and s.active), '[]'::jsonb);
end $$;

revoke all on function public.platform_create_support(text, text, text), public.platform_set_support_active(uuid, boolean), public.platform_support_set_clients(uuid, uuid[]),
  public.platform_support_list(), public.support_my_clients(), public.support_enter_client(uuid), public.support_leave(), public.support_password_changed(), public.my_support_names() from public, anon;
grant execute on function public.platform_create_support(text, text, text), public.platform_set_support_active(uuid, boolean), public.platform_support_set_clients(uuid, uuid[]),
  public.platform_support_list(), public.support_my_clients(), public.support_enter_client(uuid), public.support_leave(), public.support_password_changed(), public.my_support_names() to authenticated;
