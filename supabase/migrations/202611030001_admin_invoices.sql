begin;

create table if not exists public.eln_admin_sessions (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  password_version text not null check (password_version ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '8 hours'),
  check (expires_at <= created_at + interval '8 hours')
);

create table if not exists public.eln_admin_login_limits (
  singleton boolean primary key default true check (singleton),
  attempts integer not null check (attempts between 1 and 6),
  window_started_at timestamptz not null default now()
);

create table if not exists public.eln_invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique check (char_length(number) between 1 and 80),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  total bigint not null check (total between 0 and 1000000000000),
  revision uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.eln_invoice_profile (
  singleton boolean primary key default true check (singleton),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  revision uuid not null default gen_random_uuid()
);

alter table public.eln_admin_sessions enable row level security;
alter table public.eln_admin_login_limits enable row level security;
alter table public.eln_invoices enable row level security;
alter table public.eln_invoice_profile enable row level security;

-- Private admin storage. No browser/anon/authenticated policies are granted.
revoke all on public.eln_admin_sessions, public.eln_admin_login_limits,
  public.eln_invoices, public.eln_invoice_profile from anon, authenticated;
grant select, insert, update, delete on public.eln_admin_sessions,
  public.eln_admin_login_limits, public.eln_invoices, public.eln_invoice_profile to service_role;

-- ponytail: one admin shares five attempts per 15 minutes across all instances;
-- add trusted per-client buckets if multiple admins are introduced.
create or replace function public.eln_admin_allow_login()
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare allowed boolean;
begin
  insert into public.eln_admin_login_limits (singleton, attempts, window_started_at)
  values (true, 1, now())
  on conflict (singleton) do update set
    attempts = case
      when eln_admin_login_limits.window_started_at <= now() - interval '15 minutes' then 1
      else least(eln_admin_login_limits.attempts + 1, 6) end,
    window_started_at = case
      when eln_admin_login_limits.window_started_at <= now() - interval '15 minutes' then now()
      else eln_admin_login_limits.window_started_at end
  returning attempts <= 5 into allowed;
  return allowed;
end;
$$;

revoke all on function public.eln_admin_allow_login() from public, anon, authenticated;
grant execute on function public.eln_admin_allow_login() to service_role;

commit;
