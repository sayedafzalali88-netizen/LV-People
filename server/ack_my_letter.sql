-- A person who is not HR cannot write the LETTERS and LTR stores. This function lets him
-- save only the acknowledgement (and a short reply) of his own letter, nothing else.
create or replace function public.ack_my_letter(p_store text, p_key text, p_reply text default '')
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  c uuid := app_private.my_client();
  n int := app_private.my_num();
  d jsonb;
  today text := to_char((now() at time zone 'Asia/Kolkata')::date, 'YYYY-MM-DD');
  rep text := left(btrim(coalesce(p_reply, '')), 1000);
begin
  if c is null or n is null then raise exception 'This login is not active'; end if;
  if p_store not in ('LETTERS', 'LTR') then raise exception 'Not allowed'; end if;
  select s.data into d from public.app_store s
   where s.client_id = c and s.store = p_store and s.key = p_key for update;
  if d is null then raise exception 'The letter was not found'; end if;
  if p_store = 'LETTERS' then
    if d->>'emp' is distinct from n::text or d->>'st' is distinct from 'Issued' then raise exception 'Not allowed'; end if;
    if coalesce(d->>'ack', '') <> '' then return true; end if;
    d := d || jsonb_build_object('ack', today);
    if rep <> '' then d := d || jsonb_build_object('reply', rep); end if;
  else
    if d->>'status' is distinct from 'Issued' or coalesce(d->>'needAck', 'false') in ('false', '', '0') then raise exception 'Not allowed'; end if;
    if coalesce(d->'ack'->>(n::text), '') <> '' then return true; end if;
    d := jsonb_set(d, '{ack}', (case when jsonb_typeof(d->'ack') = 'object' then d->'ack' else '{}'::jsonb end) || jsonb_build_object(n::text, today));
    if rep <> '' then d := jsonb_set(d, '{reply}', (case when jsonb_typeof(d->'reply') = 'object' then d->'reply' else '{}'::jsonb end) || jsonb_build_object(n::text, rep)); end if;
  end if;
  update public.app_store s set data = d where s.client_id = c and s.store = p_store and s.key = p_key;
  return true;
end $$;
revoke all on function public.ack_my_letter(text, text, text) from public, anon;
grant execute on function public.ack_my_letter(text, text, text) to authenticated;
