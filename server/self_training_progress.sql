-- Self training: the progress record of a course does not carry the employee inside it
-- (the employee is only in the key "k:<employee>|<course>"), so store_guard refused it.
-- This lets a person save ONLY the progress record under his own number.
do $m$
declare
  def text := pg_get_functiondef('app_private.store_guard'::regproc);
  mark text := '  if new.store not in (''LEAVES'',''RH'',''REGS'',''AR'',''ADV'') then';
  add text := $add$  if new.store = 'SLP' then
    if me is null or new.key !~ ('^k:' || me::text || '\|[0-9]+$') or (tg_op = 'UPDATE' and (old.key <> new.key or old.store <> new.store))
       or jsonb_typeof(n->'lessons') is distinct from 'object' then raise exception 'This course progress is not yours'; end if;
    return new;
  end if;
$add$;
begin
  if position('This course progress is not yours' in def) > 0 then return; end if;
  if (length(def) - length(replace(def, mark, ''))) <> length(mark) then raise exception 'store_guard has changed: the place to add was not found once'; end if;
  execute replace(def, mark, add || mark);
end $m$;
