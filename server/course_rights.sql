-- Course rights: the Admin chooses people who may assign courses and people who may check test answers.
-- The list is in app_store, store 'LRNR' (keys k:assign and k:check, employee numbers); only HR/Admin can write it.
create or replace function app_private.course_right(p_kind text) returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.my_num() is not null and exists (select 1 from public.app_store a where a.client_id = app_private.my_client()
    and a.store = 'LRNR' and a.key = 'k:' || p_kind and jsonb_typeof(a.data) = 'array' and a.data @> to_jsonb(app_private.my_num()))
$$;
-- has this person checked an answer of that employee in that course?
create or replace function app_private.course_checked(p_emp text, p_course text) returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.course_right('check') and p_emp is distinct from app_private.my_num()::text and exists (select 1 from public.app_store a
    where a.client_id = app_private.my_client() and a.store = 'SLT' and a.data->>'emp' = p_emp and a.data->>'course' = p_course
      and a.data->>'checkedBy' = app_private.my_num()::text)
$$;
revoke all on function app_private.course_right(text) from public, anon;
revoke all on function app_private.course_checked(text,text) from public, anon;
grant execute on function app_private.course_right(text) to authenticated;
grant execute on function app_private.course_checked(text,text) to authenticated;

do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  mark text := '  if new.store = ''SLP'' then';
  add text := $add$  if new.store in ('SLASG','SLT','SLP','SLCERT') then
    declare ex jsonb; k text[]; drop_keys text[] := array['pend','marks','pct','pass','checkedBy','checkedAt'];
    begin
      -- an upsert of a saved record fires the insert rule first: look at the saved record
      if tg_op = 'UPDATE' then ex := old.data; if old.key <> new.key or old.store <> new.store then raise exception 'Not allowed'; end if;
      else select a.data into ex from public.app_store a where a.client_id = new.client_id and a.store = new.store and a.key = new.key; end if;
      if new.store = 'SLASG' then
        if app_private.course_right('assign') and n->>'by' = me::text and new.key = 'id:' || (n->>'id')
           and (ex is null or (ex->>'by' = me::text and (n - 'active') = (ex - 'active'))) then return new; end if;
        raise exception 'You do not have the right to assign courses';
      end if;
      if new.store = 'SLT' and (n->>'emp') is distinct from me::text then
        if app_private.course_right('check') and ex is not null and n->>'checkedBy' = me::text and not (n ? 'pend')
           and (ex->>'emp') is distinct from me::text and (ex->>'pend' = 'true' or ex->>'checkedBy' = me::text)
           and (n - drop_keys) = (ex - drop_keys) then return new; end if;
        raise exception 'You cannot check this answer';
      end if;
      if new.store = 'SLP' and me is not null and new.key !~ ('^k:' || me::text || '\|') then
        k := string_to_array(substr(new.key, 3), '|');
        if app_private.course_checked(k[1], k[2]) and jsonb_typeof(n->'lessons') = 'object' then return new; end if;
        raise exception 'This course progress is not yours';
      end if;
      if new.store = 'SLCERT' and (n->>'emp') is distinct from me::text then
        if ex is null and app_private.course_checked(n->>'emp', n->>'course') and not exists (select 1 from public.app_store a
            where a.client_id = new.client_id and a.store = 'SLCERT' and a.data->>'emp' = n->>'emp' and a.data->>'course' = n->>'course') then return new; end if;
        raise exception 'You cannot give this certificate';
      end if;
    end;
  end if;
$add$;
begin
  if position('You do not have the right to assign courses' in def) > 0 then return; end if;
  if (length(def) - length(replace(def, mark, ''))) <> length(mark) then raise exception 'store_guard has changed: the place to add was not found once'; end if;
  execute replace(def, mark, add || mark);
end $m$;
