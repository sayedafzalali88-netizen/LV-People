-- Training: a trainer who is not HR or Admin saves the work of the own training only.
-- A trainer is: the trainer of a session (tid), or a manager who made it (cby).
create or replace function app_private.is_trainer() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(app_private.my_role(),'') = 'manager' or exists (select 1 from public.app_store s
    where s.client_id = app_private.my_client() and s.store = 'SRC.tsess' and s.data->>'tid' = app_private.my_num()::text)
$$;

create or replace function app_private.training_ok(p_store text, p_key text, n jsonb) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  c uuid := app_private.my_client();
  me text := app_private.my_num()::text;
  o jsonb;
  s jsonb;
  mine_s boolean := false;
begin
  if c is null or me is null or n is null or p_key is distinct from 'id:' || coalesce(n->>'id','') then return false; end if;
  if p_store not in ('SRC.tsess','SRC.tatt','SRC.trev','SRC.ttest','SRC.ojt','SRC.trtpl','QB') then return false; end if;
  select a.data into o from public.app_store a where a.client_id = c and a.store = p_store and a.key = p_key;

  if p_store = 'SRC.tsess' then
    if o is null then return coalesce(app_private.my_role(),'') = 'manager' and n->>'cby' = me; end if;
    if not (coalesce(o->>'tid','') = me or coalesce(o->>'cby','') = me) then return false; end if;
    if n->>'cby' is distinct from o->>'cby' then return false; end if;
    return n->>'tid' is not distinct from o->>'tid' or coalesce(o->>'cby','') = me;
  end if;

  if p_store in ('SRC.trtpl','QB') then
    return app_private.is_trainer() and n->>'by' = me and (o is null or o->>'by' = me);
  end if;

  if p_store = 'SRC.ojt' then
    if not app_private.is_trainer() or n->>'otrainer' is distinct from me or coalesce(n->>'emp','') = me then return false; end if;
    if o is not null then return o->>'otrainer' = me and o->>'emp' = n->>'emp'; end if;
    return app_private.my_team_num(n->>'emp') or exists (select 1 from public.app_store a where a.client_id = c and a.store = 'SRC.tsess'
      and (a.data->>'tid' = me or a.data->>'cby' = me) and a.data->'aud' @> jsonb_build_array((n->>'emp')::int));
  end if;

  -- attendance, review and test result: only for a person of the audience of the own session
  select a.data into s from public.app_store a where a.client_id = c and a.store = 'SRC.tsess' and a.data->>'id' = n->>'sess' limit 1;
  mine_s := s is not null and (coalesce(s->>'tid','') = me or coalesce(s->>'cby','') = me);
  if not mine_s or coalesce(n->>'emp','') !~ '^\d+$' or not (s->'aud' @> jsonb_build_array((n->>'emp')::int)) then return false; end if;
  if o is not null and (o->>'sess' is distinct from n->>'sess' or o->>'emp' is distinct from n->>'emp') then return false; end if;
  if p_store = 'SRC.tatt' then return true; end if;
  if n->>'emp' = me then return false; end if;
  if p_store = 'SRC.trev' then return n->>'by' = me and (o is null or o->>'by' = me); end if;
  -- test result: the answers of the employee cannot be changed by the trainer
  return o is null and (n->'ans') is null or o is not null and (o->'ans') is not distinct from (n->'ans');
end $$;
revoke all on function app_private.is_trainer() from public, anon;
revoke all on function app_private.training_ok(text,text,jsonb) from public, anon;
grant execute on function app_private.is_trainer() to authenticated;
grant execute on function app_private.training_ok(text,text,jsonb) to authenticated;

drop policy if exists store_write_training_add on public.app_store;
drop policy if exists store_write_training_change on public.app_store;
create policy store_write_training_add on public.app_store for insert to authenticated
  with check (client_id = app_private.my_client() and app_private.training_ok(store, key, data));
create policy store_write_training_change on public.app_store for update to authenticated
  using (client_id = app_private.my_client() and store in ('SRC.tsess','SRC.tatt','SRC.trev','SRC.ttest','SRC.ojt','SRC.trtpl','QB'))
  with check (client_id = app_private.my_client() and app_private.training_ok(store, key, data));

-- the existing guard: let through exactly what training_ok allows; keep refusing the rest
do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  mark text := '  if new.store not in (''LEAVES'',''RH'',''REGS'',''AR'',''ADV'') then';
  add text := $add$  if new.store in ('SRC.tsess','SRC.tatt','SRC.trev','SRC.ttest','SRC.ojt','SRC.trtpl','QB') then
    if app_private.training_ok(new.store, new.key, new.data) then return new; end if;
    if new.store <> 'SRC.ttest' then raise exception 'This training record is not yours'; end if;
  end if;
$add$;
begin
  if position('This training record is not yours' in def) > 0 then return; end if;
  if (length(def) - length(replace(def, mark, ''))) <> length(mark) then raise exception 'store_guard has changed: the place to add was not found once'; end if;
  execute replace(def, mark, add || mark);
end $m$;

-- the start of a timed test is kept by the server, so that a page refresh does not start the time again
create table if not exists app_private.test_start (
  client_id uuid not null, sess bigint not null, emp int not null, started timestamptz not null default now(),
  primary key (client_id, sess, emp));
revoke all on app_private.test_start from public, anon, authenticated;

create or replace function public.start_test(p_sess bigint) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  c uuid := app_private.my_client();
  n int := app_private.my_num();
  s jsonb;
  t timestamptz;
begin
  if c is null or n is null then raise exception 'This login is not active'; end if;
  select a.data into s from public.app_store a where a.client_id = c and a.store = 'SRC.tsess' and a.data->>'id' = p_sess::text limit 1;
  if s is null or not (s->'aud' @> jsonb_build_array(n)) then raise exception 'This test is not for you'; end if;
  insert into app_private.test_start(client_id, sess, emp) values (c, p_sess, n) on conflict do nothing;
  select x.started into t from app_private.test_start x where x.client_id = c and x.sess = p_sess and x.emp = n;
  -- how many milliseconds have passed, so that the clock of the device does not matter
  return (extract(epoch from (clock_timestamp() - t)) * 1000)::bigint;
end $$;
revoke all on function public.start_test(bigint) from public, anon;
grant execute on function public.start_test(bigint) to authenticated;
