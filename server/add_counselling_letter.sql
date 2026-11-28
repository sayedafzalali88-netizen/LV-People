-- A manager cannot write the LETTERS store. This function adds one thing only: the counselling
-- letter of a person of the own team (or of a counselling case given to this manager).
create or replace function public.add_counselling_letter(p_data jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  c uuid := app_private.my_client();
  n int := app_private.my_num();
  v_emp text := p_data->>'emp';
  v_id bigint;
  v_no text := coalesce(p_data->>'no', '');
  v_seq bigint;
  v_head text;
  v_date text := coalesce(p_data->>'date', '');
  today text := to_char((now() at time zone 'Asia/Kolkata')::date, 'YYYY-MM-DD');
  d jsonb;
begin
  if c is null or n is null then raise exception 'This login is not active'; end if;
  if coalesce(app_private.my_role(), '') <> 'manager' then raise exception 'Not allowed'; end if;
  if v_emp is null or v_emp !~ '^\d+$' or v_emp = n::text then raise exception 'Not allowed'; end if;
  if not (app_private.my_team_num(v_emp) or exists (select 1 from public.app_store s
        where s.client_id = c and s.store = 'CT' and s.data->>'emp' = v_emp and s.data->>'asg' = n::text)) then
    raise exception 'This person is not in your team';
  end if;
  if length(coalesce(p_data->>'body', '')) not between 1 and 8000 then raise exception 'The letter text is missing or too long'; end if;
  if v_date !~ '^\d{4}-\d\d-\d\d$' or v_date > today then v_date := today; end if;
  if v_no !~ '^[A-Z]{2,6}/\d{4}-\d\d/\d{1,8}$' then raise exception 'The letter number is not valid'; end if;
  perform pg_advisory_xact_lock(hashtext('letters:' || c::text));
  v_head := regexp_replace(v_no, '\d+$', '');
  v_seq := substring(v_no from '\d+$')::bigint;
  -- one number series for all letters: take the next free number when this one is used
  if exists (select 1 from public.app_store s where s.client_id = c and s.store = 'LETTERS' and substring(s.data->>'no' from '\d+$')::bigint = v_seq) then
    select coalesce(max(substring(s.data->>'no' from '\d+$')::bigint), 0) + 1 into v_seq
      from public.app_store s where s.client_id = c and s.store = 'LETTERS';
    v_no := v_head || lpad(v_seq::text, greatest(4, length(v_seq::text)), '0');
  end if;
  v_id := case when coalesce(p_data->>'id', '') ~ '^\d{1,12}$' then (p_data->>'id')::bigint end;
  if v_id is null or exists (select 1 from public.app_store s where s.client_id = c and s.store = 'LETTERS' and s.key = 'id:' || v_id) then
    select coalesce(max((s.data->>'id')::bigint), 0) + 1 into v_id
      from public.app_store s where s.client_id = c and s.store <> 'AUDIT' and s.data->>'id' ~ '^\d{1,12}$';
  end if;
  d := jsonb_build_object('id', v_id, 'no', v_no, 'type', 'Counselling Letter', 'emp', v_emp::int, 'by', n, 'date', v_date,
       'subject', left(coalesce(p_data->>'subject', 'Counselling'), 200), 'body', p_data->>'body', 'ack', '', 'st', 'Issued');
  insert into public.app_store(client_id, store, key, data) values (c, 'LETTERS', 'id:' || v_id, d);
  return jsonb_build_object('id', v_id, 'no', v_no);
end $$;
revoke all on function public.add_counselling_letter(jsonb) from public, anon;
grant execute on function public.add_counselling_letter(jsonb) to authenticated;
