-- Platform console: client details and SaaS billing.
-- clients.profile holds the client's legal name, GSTIN, PAN, state, address, contact, signer and billing start.
-- An invoice is computed in the console from the accepted quotation (a draft is never stored);
-- issuing stores it with the next number of the financial year. A cycle billed outside the app is stored as "skipped".
-- Only the SaaS owner (platform admin) reads or writes these.

alter table public.clients add column if not exists profile jsonb not null default '{}'::jsonb;

create table if not exists public.platform_invoices (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete restrict,
  no text unique,
  fy text,
  status text not null check (status in ('issued','skipped','cancelled')),
  period_from date not null,
  period_to date not null,
  inv_date date,
  due_date date,
  data jsonb not null default '{}'::jsonb,
  taxable numeric(14,2) not null default 0,
  cgst numeric(14,2) not null default 0,
  sgst numeric(14,2) not null default 0,
  igst numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  note text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  cancelled_at timestamptz,
  cancelled_by uuid,
  cancel_reason text
);
create unique index if not exists platform_invoices_cycle on public.platform_invoices (client_id, period_from) where status <> 'cancelled';
alter table public.platform_invoices enable row level security;
drop policy if exists pinv_select on public.platform_invoices;
create policy pinv_select on public.platform_invoices for select to authenticated using (app_private.is_platform());

create table if not exists public.platform_payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.platform_invoices(id) on delete restrict,
  amount numeric(14,2) not null default 0 check (amount >= 0),
  tds numeric(14,2) not null default 0 check (tds >= 0),
  paid_on date not null,
  mode text,
  ref text,
  note text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  check (amount + tds > 0)
);
create index if not exists platform_payments_inv on public.platform_payments (invoice_id);
alter table public.platform_payments enable row level security;
drop policy if exists ppay_select on public.platform_payments;
drop policy if exists ppay_insert on public.platform_payments;
drop policy if exists ppay_delete on public.platform_payments;
create policy ppay_select on public.platform_payments for select to authenticated using (app_private.is_platform());
create policy ppay_insert on public.platform_payments for insert to authenticated with check (app_private.is_platform() and exists (select 1 from public.platform_invoices i where i.id = invoice_id and i.status = 'issued'));
create policy ppay_delete on public.platform_payments for delete to authenticated using (app_private.is_platform());

-- issue: the next number of the financial year, PREFIX/26-27/0001; due date from "Payment due in (days)"
create or replace function public.platform_issue_invoice(p jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare d date; v_fy text; pre text; n int; days int; r public.platform_invoices;
begin
  if not app_private.is_platform() then raise exception 'Not allowed'; end if;
  d := coalesce((p->>'inv_date')::date, current_date);
  v_fy := case when extract(month from d) >= 4 then to_char(d,'YY') || '-' || to_char(d + interval '1 year','YY')
             else to_char(d - interval '1 year','YY') || '-' || to_char(d,'YY') end;
  select coalesce(nullif(regexp_replace(upper(value->>'invPrefix'),'[^A-Z0-9-]','','g'),''),'MHR'), coalesce(nullif(value->>'payDays','')::int,15)
    into pre, days from public.platform_settings where key = 'company';
  pre := left(coalesce(pre,'MHR'),5); days := coalesce(days,15);
  perform pg_advisory_xact_lock(hashtext('platform_invoice_no'));
  select coalesce(max(split_part(no,'/',3)::int),0) + 1 into n from public.platform_invoices where fy = v_fy and no is not null and split_part(no,'/',3) ~ '^\d+$';
  insert into public.platform_invoices (client_id, no, fy, status, period_from, period_to, inv_date, due_date, data, taxable, cgst, sgst, igst, total)
  values ((p->>'client_id')::uuid, pre || '/' || v_fy || '/' || lpad(n::text,4,'0'), v_fy, 'issued', (p->>'period_from')::date, (p->>'period_to')::date, d, d + days,
          coalesce(p->'data','{}'::jsonb), coalesce((p->>'taxable')::numeric,0), coalesce((p->>'cgst')::numeric,0), coalesce((p->>'sgst')::numeric,0), coalesce((p->>'igst')::numeric,0), coalesce((p->>'total')::numeric,0))
  returning * into r;
  return to_jsonb(r);
end $$;

-- a cycle billed outside the app: kept so it is not offered again
create or replace function public.platform_skip_cycle(p_client uuid, p_from date, p_to date, p_reason text)
returns void language plpgsql security definer set search_path to '' as $$
begin
  if not app_private.is_platform() then raise exception 'Not allowed'; end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'A reason is required'; end if;
  insert into public.platform_invoices (client_id, status, period_from, period_to, note) values (p_client, 'skipped', p_from, p_to, trim(p_reason));
end $$;

-- cancel an issued invoice (its number is never used again) or undo a skip; the cycle is offered again
create or replace function public.platform_cancel_invoice(p_id uuid, p_reason text)
returns void language plpgsql security definer set search_path to '' as $$
begin
  if not app_private.is_platform() then raise exception 'Not allowed'; end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'A reason is required'; end if;
  if exists (select 1 from public.platform_payments where invoice_id = p_id) then raise exception 'Remove the payments of this invoice first'; end if;
  update public.platform_invoices set status = 'cancelled', cancelled_at = now(), cancelled_by = auth.uid(), cancel_reason = trim(p_reason) where id = p_id and status in ('issued','skipped');
  if not found then raise exception 'Invoice not found or already cancelled'; end if;
end $$;

revoke all on function public.platform_issue_invoice(jsonb) from public, anon;
revoke all on function public.platform_skip_cycle(uuid,date,date,text) from public, anon;
revoke all on function public.platform_cancel_invoice(uuid,text) from public, anon;
grant execute on function public.platform_issue_invoice(jsonb) to authenticated;
grant execute on function public.platform_skip_cycle(uuid,date,date,text) to authenticated;
grant execute on function public.platform_cancel_invoice(uuid,text) to authenticated;
grant select on public.platform_invoices to authenticated;
grant select, insert, delete on public.platform_payments to authenticated;
