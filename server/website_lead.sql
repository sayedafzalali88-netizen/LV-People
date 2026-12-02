-- Website lead: the form on mirrorhr.pro (Free trial / Book a demo / Contact) writes a new row in Enquiries.
-- Needs enquiries.sql and free_trial.sql (track column). Safe to run again. Changes no existing data.
-- The website can only ADD a lead through this one function. It cannot read anything.

create or replace function public.submit_web_lead(p jsonb, hp text default '') returns text language plpgsql security definer set search_path = '' as $function$
declare mb text; n int; kind text; trk text; note text; recent int; r record; ex record;
begin
  if coalesce(hp,'') <> '' then return 'ENQ-0000'; end if;                      -- a hidden field that a person never fills: a robot did
  if jsonb_typeof(p) <> 'object' then raise exception 'Invalid form'; end if;
  if length(p::text) > 3000 then raise exception 'The form is too long'; end if;
  mb := regexp_replace(trim(coalesce(p->>'mobile','')), '^(\+?91|0)', '');
  mb := regexp_replace(mb, '[\s-]', '', 'g');
  kind := case when p->>'kind' in ('trial','demo','contact') then p->>'kind' else 'contact' end;
  if length(trim(coalesce(p->>'legal',''))) < 2 or length(p->>'legal') > 150 then raise exception 'Write the company name'; end if;
  if length(trim(coalesce(p->>'person',''))) < 2 or length(p->>'person') > 100 then raise exception 'Write your name'; end if;
  if mb !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a 10 digit mobile number'; end if;
  if trim(coalesce(p->>'email','')) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(p->>'email') > 120 then raise exception 'Enter a valid email'; end if;
  begin n := nullif(trim(coalesce(p->>'employees','')),'')::int; exception when others then n := null; end;
  if n is not null and (n < 1 or n > 100000) then raise exception 'Enter the number of employees'; end if;
  select count(*) into recent from public.enquiries where created_at > now() - interval '1 hour' and data->>'source' = 'website';
  if recent >= 30 then raise exception 'Too many requests right now. Please email us at support_s@mirrorhr.pro'; end if;
  -- the same mobile again within 90 days: do not make a second enquiry, the team already has it
  select * into ex from public.enquiries where mobile = mb and status <> 'lost' and created_at > now() - interval '90 days' order by created_at desc limit 1;
  if ex.id is not null then return 'ENQ-' || lpad(ex.no::text, 4, '0'); end if;
  trk := case when kind = 'trial' then 'trial' else 'paid' end;
  note := case kind when 'trial' then 'Free trial request from the website.' when 'demo' then 'Demo request from the website.' else 'Message from the website.' end
    || case when nullif(trim(coalesce(p->>'interest','')),'') is not null then ' Interested in: ' || left(trim(p->>'interest'), 200) || '.' else '' end
    || case when nullif(trim(coalesce(p->>'message','')),'') is not null then ' Message: ' || left(trim(p->>'message'), 600) else '' end;
  insert into public.enquiries (mobile, track, data) values (mb, trk, jsonb_build_object(
    'legal', trim(p->>'legal'), 'person', trim(p->>'person'), 'mobile', mb, 'email', lower(trim(p->>'email')),
    'employees', n, 'mods', '[]'::jsonb, 'note', note, 'source', 'website', 'kind', kind)) returning * into r;
  return 'ENQ-' || lpad(r.no::text, 4, '0');
end $function$;
revoke all on function public.submit_web_lead(jsonb, text) from public;
grant execute on function public.submit_web_lead(jsonb, text) to anon, authenticated;

-- To go back: drop function public.submit_web_lead(jsonb, text);
