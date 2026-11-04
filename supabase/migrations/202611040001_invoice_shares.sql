begin;

create table public.eln_invoice_shares (
  token text primary key check (token ~ '^[A-Za-z0-9_-]{43}$'),
  invoice_id uuid not null references public.eln_invoices(id),
  invoice_revision uuid not null,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create unique index eln_invoice_shares_active_revision
  on public.eln_invoice_shares (invoice_id, invoice_revision) where revoked_at is null;

alter table public.eln_invoice_shares enable row level security;
revoke all on public.eln_invoice_shares from public, anon, authenticated, service_role;
grant select, insert on public.eln_invoice_shares to service_role;
-- Published content and tokens cannot be edited through the server API.
grant update (revoked_at) on public.eln_invoice_shares to service_role;

notify pgrst, 'reload schema';
commit;
