-- Enquiry form, two steps.
-- Step 1 (public form): company name, address, contact person, what the client wants Mirror-HR for. No GSTIN / PAN / CIN.
-- Step 2 (our team, after talking to the client): legal name, GSTIN, PAN, CIN, authorised person, contacts, modules.
-- Run once in Supabase > SQL Editor (after enquiries.sql). Safe to run again. No data is deleted.

create or replace function public.submit_enquiry(p jsonb, hp text default '')
returns text language plpgsql security definer set search_path to '' as $function$
declare g text; mb text; n int; recent int; r record;
begin
  if coalesce(hp,'') <> '' then return 'ENQ-0000'; end if;
  if jsonb_typeof(p) <> 'object' then raise exception 'Invalid form'; end if;
  g := upper(trim(coalesce(p->>'gstin','')));   -- sent only by an old copy of the form
  mb := trim(coalesce(p->>'mobile',''));
  if length(trim(coalesce(p->>'legal',''))) < 2 or length(p->>'legal') > 150 then raise exception 'Write the name of the company'; end if;
  if g <> '' and g !~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$' then raise exception 'GSTIN looks wrong (like 27ABCDE1234F1Z5)'; end if;
  if length(trim(coalesce(p->>'address',''))) < 5 then raise exception 'Write the address'; end if;
  if length(trim(coalesce(p->>'person',''))) < 2 then raise exception 'Write the name of the contact person'; end if;
  if mb !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a 10 digit mobile number'; end if;
  if trim(coalesce(p->>'email','')) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email'; end if;
  begin n := (p->>'employees')::int; exception when others then n := null; end;
  if n is null or n < 1 or n > 100000 then raise exception 'Enter the number of employees'; end if;
  if length(p::text) > 6000 then raise exception 'The form is too long'; end if;
  select count(*) into recent from public.enquiries where created_at > now() - interval '1 hour';
  if recent >= 100 then raise exception 'Too many enquiries right now. Please try again later.'; end if;
  if exists (select 1 from public.enquiries where (mobile = mb or (g <> '' and gstin = g)) and status <> 'lost' and created_at > now() - interval '90 days') then
    raise exception 'We already have an enquiry from this mobile number. Our team will contact you.'; end if;
  -- the details of step 2 can only be written by our team
  insert into public.enquiries (gstin, mobile, data)
  values (nullif(g,''), mb, p - array['legalName','signer','signerDesig']) returning * into r;
  return 'ENQ-' || lpad(r.no::text, 4, '0');
end $function$;

create or replace function public.enquiry_save_details(p_id uuid, p jsonb)
returns void language plpgsql security definer set search_path to '' as $function$
declare g text; pn text; keep jsonb; st text;
begin
  if not app_private.is_plat_staff() then raise exception 'Only the Mirror-HR team can change these details'; end if;
  if jsonb_typeof(p) <> 'object' or length(p::text) > 5000 then raise exception 'Invalid details'; end if;
  select status into st from public.enquiries where id = p_id for update;
  if st is null then raise exception 'Enquiry not found'; end if;
  if st = 'live' then raise exception 'This client is already live'; end if;
  g := upper(trim(coalesce(p->>'gstin','')));
  pn := upper(trim(coalesce(p->>'pan','')));
  if g <> '' and g !~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$' then raise exception 'GSTIN looks wrong'; end if;
  if pn <> '' and pn !~ '^[A-Z]{5}[0-9]{4}[A-Z]$' then raise exception 'PAN looks wrong'; end if;
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) into keep from jsonb_each(p)
   where key in ('legalName','trade','gstin','pan','cin','signer','signerDesig','bill','support','mods');
  update public.enquiries
     set data = data || keep, gstin = case when p ? 'gstin' then nullif(g,'') else gstin end, updated_at = now()
   where id = p_id;
end $function$;

revoke all on function public.enquiry_save_details(uuid, jsonb) from public, anon;
grant execute on function public.enquiry_save_details(uuid, jsonb) to authenticated;
