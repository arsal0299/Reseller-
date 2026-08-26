-- ============================================================
-- Child Reseller Site — Database Schema (Postgres / Supabase)
-- ============================================================
-- One reseller (the site owner) per deployment. Their Temp-Numb
-- API key is NOT stored in this schema in plaintext — see
-- reseller_settings.api_key_encrypted, which is only ever
-- decrypted server-side (see server/tempNumbClient.ts).

-- ---------- Reseller / admin config (singleton-ish, but built
-- ---------- as a table in case you ever want multi-tenant later)
create table reseller_settings (
  id                  uuid primary key default gen_random_uuid(),
  site_name           text not null default 'My Reseller Site',
  logo_url            text,
  primary_color       text default '#6366f1',
  api_key_encrypted   text not null,   -- encrypted at rest (see notes below)
  api_key_last4       text,            -- for display in admin UI e.g. "••••live_a1b2"
  wallet_cache_balance numeric(14,4),  -- last known Temp-Numb wallet balance
  wallet_cache_at      timestamptz,    -- when it was last refreshed
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ---------- Customers (the child site's own end-users) ----------
create table customers (
  id              uuid primary key default gen_random_uuid(),
  email           text unique not null,
  password_hash   text not null,
  display_name    text,
  wallet_balance  numeric(14,4) not null default 0,
  is_banned       boolean not null default false,
  created_at      timestamptz not null default now()
);

create table wallet_transactions (
  id             uuid primary key default gen_random_uuid(),
  customer_id    uuid not null references customers(id) on delete cascade,
  amount         numeric(14,4) not null,  -- positive = credit, negative = debit
  type           text not null check (type in
                   ('topup','order_charge','order_refund','smm_charge','smm_refund','admin_adjustment')),
  reference_id   uuid,                    -- points to number_orders.id or smm_orders.id
  note           text,
  created_at     timestamptz not null default now()
);
create index on wallet_transactions (customer_id, created_at desc);

-- ---------- Service catalog (mirrors Temp-Numb /services, /countries) ----------
create table service_catalog (
  id                uuid primary key default gen_random_uuid(),
  server            text not null default '1' check (server in ('1','2','3','4')), -- which mother-site provider pool
  provider_service  text not null,        -- Temp-Numb's raw service code, e.g. "whatsapp"
  provider_country  text,                 -- Temp-Numb's raw country code (servers 1/2/3)
  provider_country_id integer,            -- Temp-Numb's numeric countryId (server 4 ONLY - required to order)
  display_name      text,                 -- reseller's custom name, e.g. "WhatsApp OTP"
  wholesale_price   numeric(14,4) not null, -- last known cost from Temp-Numb (cached for markup calc)
  retail_price      numeric(14,4) not null, -- what the reseller charges their customers
  is_enabled        boolean not null default true,
  sort_order         int default 0,
  updated_at        timestamptz not null default now(),
  unique (server, provider_service, provider_country, provider_country_id)
);

-- ---------- Number orders (virtual number / OTP requests) ----------
create table number_orders (
  id                  uuid primary key default gen_random_uuid(),
  customer_id         uuid not null references customers(id),
  service_catalog_id  uuid references service_catalog(id),
  server              text,               -- which mother-site server fulfilled this (1/2/3/4)
  provider_request_id text,               -- Temp-Numb's request.id from POST /request_number
  phone_number        text,
  retail_price_charged numeric(14,4) not null,
  status              text not null default 'pending'
                        check (status in ('pending','active','completed','expired','released','failed','refunded')),
  otp_code            text,
  otp_received_at     timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index on number_orders (customer_id, created_at desc);
create index on number_orders (status) where status in ('pending','active');

-- ---------- SMM catalog ----------
create table smm_catalog (
  id                uuid primary key default gen_random_uuid(),
  provider_service_id text not null,      -- Temp-Numb's smm service id
  display_name      text,
  category          text,
  wholesale_rate_per_1000 numeric(14,4) not null,
  retail_rate_per_1000    numeric(14,4) not null,
  min_quantity       int,
  max_quantity       int,
  is_enabled         boolean not null default true,
  updated_at         timestamptz not null default now(),
  unique (provider_service_id)
);

-- ---------- SMM orders ----------
create table smm_orders (
  id                  uuid primary key default gen_random_uuid(),
  customer_id         uuid not null references customers(id),
  smm_catalog_id      uuid references smm_catalog(id),
  provider_order_id   text,               -- Temp-Numb's smm/order id
  link                text not null,
  quantity            int not null,
  retail_price_charged numeric(14,4) not null,
  status              text not null default 'pending'
                        check (status in ('pending','in_progress','completed','partial','canceled','failed','refunded')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index on smm_orders (customer_id, created_at desc);

-- ---------- Announcements ----------
create table announcements (
  id          uuid primary key default gen_random_uuid(),
  message     text not null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- Audit log for every Temp-Numb API call (requirement #4) ----------
create table provider_api_log (
  id            bigint generated always as identity primary key,
  endpoint      text not null,
  method        text not null,
  request_body  jsonb,
  response_status int,
  response_body jsonb,
  related_customer_id uuid references customers(id),
  related_order_id    uuid,   -- number_orders.id or smm_orders.id, no FK since it's polymorphic
  created_at    timestamptz not null default now()
);
create index on provider_api_log (created_at desc);

-- ---------- Admin-side manual balance adjustment / audit ----------
create table admin_actions (
  id           uuid primary key default gen_random_uuid(),
  action_type  text not null,   -- 'ban','unban','balance_adjust','price_change', etc
  target_customer_id uuid references customers(id),
  details      jsonb,
  created_at   timestamptz not null default now()
);

-- ---------- Password reset tokens (customer-facing "forgot password") ----------
create table password_reset_tokens (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references customers(id) on delete cascade,
  token_hash   text not null,   -- sha256 of the raw token; raw token only ever goes in the email link
  expires_at   timestamptz not null,
  used_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index on password_reset_tokens (customer_id);

-- ---------- Low-balance alert flag on the reseller's own account ----------
-- Set automatically the first time a Temp-Numb call fails because the
-- reseller's own wallet on the mother site is empty/insufficient.
-- Cleared when the admin updates the wallet figure in Admin -> Wallet.
alter table reseller_settings
  add column if not exists low_balance_alert boolean not null default false,
  add column if not exists low_balance_at     timestamptz;

-- ---------- Admin 2FA (TOTP) ----------
-- The admin login is a single shared account (env-var username/password),
-- so 2FA lives on the one reseller_settings row rather than a per-user
-- table. totp_secret_encrypted is encrypted the same way as the Temp-Numb
-- API key (see api/_lib/crypto.js).
alter table reseller_settings
  add column if not exists totp_secret_encrypted text,
  add column if not exists totp_enabled boolean not null default false;

-- ---------- Revocable admin sessions ----------
-- Bumped by "Log out all sessions" in the admin panel. Every admin JWT
-- carries the version number that was current when it was issued; if it
-- doesn't match the current value here, the token is rejected even
-- though it hasn't technically expired yet. This is the recovery lever
-- if an admin cookie is ever stolen or a device is lost.
alter table reseller_settings
  add column if not exists admin_session_version integer not null default 1;

-- ---------- Rate limiting for auth endpoints ----------
-- Login/register/forgot-password all record an attempt here first;
-- if an identifier (IP address) has too many attempts in the window,
-- the request is rejected before touching passwords at all.
create table auth_attempts (
  id          bigint generated always as identity primary key,
  scope       text not null,   -- 'login' | 'register' | 'forgot_password'
  identifier  text not null,   -- client IP (or email, see api/_lib/rateLimit.js)
  created_at  timestamptz not null default now()
);
create index on auth_attempts (scope, identifier, created_at desc);

-- ============================================================
-- Atomic order placement / refund (fixes the balance-check-then
-- -deduct race condition from v1: both steps now happen inside a
-- single Postgres transaction via `select ... for update`, so two
-- concurrent requests from the same customer can't both pass the
-- balance check before either deducts).
-- ============================================================

create or replace function place_number_order(
  p_customer_id uuid,
  p_service_catalog_id uuid,
  p_price numeric,
  p_server text default '1'
) returns uuid
language plpgsql
as $$
declare
  v_balance numeric;
  v_banned boolean;
  v_order_id uuid;
begin
  select wallet_balance, is_banned into v_balance, v_banned
  from customers where id = p_customer_id
  for update; -- locks this customer's row until the transaction commits

  if v_balance is null then
    raise exception 'CUSTOMER_NOT_FOUND';
  end if;
  if v_banned then
    raise exception 'CUSTOMER_BANNED';
  end if;
  if v_balance < p_price then
    raise exception 'INSUFFICIENT_BALANCE';
  end if;

  update customers set wallet_balance = wallet_balance - p_price where id = p_customer_id;

  insert into number_orders (customer_id, service_catalog_id, retail_price_charged, status, server)
  values (p_customer_id, p_service_catalog_id, p_price, 'pending', p_server)
  returning id into v_order_id;

  insert into wallet_transactions (customer_id, amount, type, reference_id)
  values (p_customer_id, -p_price, 'order_charge', v_order_id);

  return v_order_id;
end;
$$;

-- p_new_status: 'failed' for a provider-call failure refund, 'released'
-- for a customer-initiated release-before-OTP refund.
create or replace function refund_number_order(
  p_order_id uuid,
  p_reason text,
  p_new_status text default 'failed'
) returns void
language plpgsql
as $$
declare
  v_customer_id uuid;
  v_price numeric;
  v_status text;
begin
  select customer_id, retail_price_charged, status into v_customer_id, v_price, v_status
  from number_orders where id = p_order_id
  for update;

  if v_status not in ('pending', 'active') then
    return; -- already resolved (completed/refunded/etc) - never double-refund
  end if;

  update customers set wallet_balance = wallet_balance + v_price where id = v_customer_id;

  insert into wallet_transactions (customer_id, amount, type, reference_id, note)
  values (v_customer_id, v_price, 'order_refund', p_order_id, p_reason);

  update number_orders set status = p_new_status where id = p_order_id;
end;
$$;

create or replace function place_smm_order(
  p_customer_id uuid,
  p_smm_catalog_id uuid,
  p_link text,
  p_quantity int,
  p_price numeric
) returns uuid
language plpgsql
as $$
declare
  v_balance numeric;
  v_banned boolean;
  v_order_id uuid;
begin
  select wallet_balance, is_banned into v_balance, v_banned
  from customers where id = p_customer_id
  for update;

  if v_balance is null then
    raise exception 'CUSTOMER_NOT_FOUND';
  end if;
  if v_banned then
    raise exception 'CUSTOMER_BANNED';
  end if;
  if v_balance < p_price then
    raise exception 'INSUFFICIENT_BALANCE';
  end if;

  update customers set wallet_balance = wallet_balance - p_price where id = p_customer_id;

  insert into smm_orders (customer_id, smm_catalog_id, link, quantity, retail_price_charged, status)
  values (p_customer_id, p_smm_catalog_id, p_link, p_quantity, p_price, 'pending')
  returning id into v_order_id;

  insert into wallet_transactions (customer_id, amount, type, reference_id)
  values (p_customer_id, -p_price, 'smm_charge', v_order_id);

  return v_order_id;
end;
$$;

create or replace function refund_smm_order(
  p_order_id uuid,
  p_reason text
) returns void
language plpgsql
as $$
declare
  v_customer_id uuid;
  v_price numeric;
  v_status text;
begin
  select customer_id, retail_price_charged, status into v_customer_id, v_price, v_status
  from smm_orders where id = p_order_id
  for update;

  if v_status not in ('pending', 'active') then
    return;
  end if;

  update customers set wallet_balance = wallet_balance + v_price where id = v_customer_id;

  insert into wallet_transactions (customer_id, amount, type, reference_id, note)
  values (v_customer_id, v_price, 'smm_refund', p_order_id, p_reason);

  update smm_orders set status = 'failed' where id = p_order_id;
end;
$$;
