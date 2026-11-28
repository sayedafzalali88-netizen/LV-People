-- store_guard stops a person who is not HR from changing a record he is not part of. A company
-- letter (LTR) does not name the reader, so his own acknowledgement was stopped. This adds one
-- narrow exception: nothing may change except HIS OWN new entry in "ack" (and his own "reply").
-- Everything else stays as it was. The block is inserted into the existing function.
do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  mark text := '  if new.store not in (''LEAVES'',''RH'',''REGS'',''AR'',''ADV'') then';
  add text := $add$  if new.store = 'LTR' and tg_op = 'UPDATE' and me is not null and old.key = new.key and old.store = new.store
     and old.client_id = new.client_id and o->>'status' = 'Issued'
     and (n - 'ack' - 'reply') = (o - 'ack' - 'reply')
     and jsonb_typeof(n->'ack') = 'object'
     and coalesce(o->'ack'->>(me::text), '') = '' and coalesce(n->'ack'->>(me::text), '') ~ '^\d{4}-\d\d-\d\d$'
     and ((n->'ack') - (me::text)) = ((case when jsonb_typeof(o->'ack') = 'object' then o->'ack' else '{}'::jsonb end) - (me::text))
     and ((case when jsonb_typeof(n->'reply') = 'object' then n->'reply' else '{}'::jsonb end) - (me::text))
         = ((case when jsonb_typeof(o->'reply') = 'object' then o->'reply' else '{}'::jsonb end) - (me::text))
     and (n->'reply' is not distinct from o->'reply' or jsonb_typeof(n->'reply') = 'object') then
    return new;
  end if;
$add$;
begin
  if position('new.store = ''LTR'' and tg_op = ''UPDATE''' in def) > 0 then return; end if;
  if (length(def) - length(replace(def, mark, ''))) <> length(mark) then raise exception 'store_guard has changed: the place to add was not found once'; end if;
  execute replace(def, mark, add || mark);
end $m$;
