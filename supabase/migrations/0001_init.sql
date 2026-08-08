-- 0001_init.sql
-- Dolar — initial schema, RLS, and auth-provider-agnostic helpers.
--
-- Auth model: every row is owned by a `users.id` (uuid). The user is identified
-- by `users.auth_id`, which holds either:
--   • the Privy sub (in production), read from auth.jwt() ->> 'sub'
--   • a dev-only auth_id (during local development), passed via the
--     `x-dev-auth-id` request header (see lib/devAuth.ts)
--
-- All policies route through `current_user_id()`, so swapping auth providers
-- later is a one-function change.

-- ─── Extensions ────────────────────────────────────────────────────────────
create extension if not exists "pgcrypto";

-- ─── Tables ────────────────────────────────────────────────────────────────

create table if not exists users (
  id                  uuid primary key default gen_random_uuid(),
  auth_id             text unique not null,
  username            text unique,
  display_name        text,
  email               text,
  country             text,
  avatar_color        text,
  cuit                text,
  fiscal_address      text,
  monotributo_category text,
  point_of_sale       int default 1,
  created_at          timestamptz default now()
);

create table if not exists wallets (
  user_id                   uuid primary key references users(id) on delete cascade,
  balance_usdc              numeric(20,6) default 0,
  yield_enabled             boolean default true,
  apy                       numeric(5,4) default 0.04,
  last_yield_accrual_at     timestamptz default now(),
  usdc_address              text,
  virtual_bank_routing      text,
  virtual_bank_account      text,
  virtual_bank_name         text,
  bridge_customer_id        text,
  bridge_virtual_account_id text
);

create table if not exists transactions (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references users(id) on delete cascade,
  type                  text not null check (type in ('receive','send','card_spend','yield','topup')),
  amount_usd            numeric(20,6) not null,
  status                text not null default 'completed',
  counterparty_name     text,
  counterparty_color    text,
  counterparty_external boolean default false,
  description           text,
  merchant_name         text,
  peso_amount           numeric(20,2),
  fx_rate               numeric(20,6),
  created_at            timestamptz default now()
);

create index if not exists transactions_user_created_idx
  on transactions (user_id, created_at desc);

create table if not exists cards (
  user_id            uuid primary key references users(id) on delete cascade,
  last4              text,
  exp_month          int,
  exp_year           int,
  network            text default 'visa',
  status             text default 'active',
  monthly_spend_usd  numeric(20,6) default 0
);

create table if not exists facturas (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references users(id) on delete cascade,
  transaction_id  uuid not null references transactions(id) on delete cascade,
  sequence_number int not null,
  cae             text,
  pdf_url         text,
  status          text default 'draft',
  created_at      timestamptz default now(),
  unique (user_id, sequence_number)
);

-- ─── Auth helper ───────────────────────────────────────────────────────────
-- Reads the auth_id from JWT first (production: Privy or Supabase auth),
-- falls back to the `x-dev-auth-id` request header for local development.
-- Stable + security definer so it can read auth.jwt() and request.headers.

create or replace function current_user_id() returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_auth_id text;
  v_id      uuid;
begin
  -- Production path: JWT sub claim
  begin
    v_auth_id := nullif(auth.jwt() ->> 'sub', '');
  exception when others then
    v_auth_id := null;
  end;

  -- Dev fallback: x-dev-auth-id request header
  if v_auth_id is null then
    begin
      v_auth_id := nullif(
        current_setting('request.headers', true)::json ->> 'x-dev-auth-id',
        ''
      );
    exception when others then
      v_auth_id := null;
    end;
  end if;

  if v_auth_id is null then
    return null;
  end if;

  select id into v_id from users where auth_id = v_auth_id;
  return v_id;
end;
$$;

grant execute on function current_user_id() to anon, authenticated;

-- ─── RLS ───────────────────────────────────────────────────────────────────

alter table users        enable row level security;
alter table wallets      enable row level security;
alter table transactions enable row level security;
alter table cards        enable row level security;
alter table facturas     enable row level security;

-- users: a row is "yours" if its id matches current_user_id().
-- INSERT is special — current_user_id() returns null until the row exists,
-- so we allow INSERT when the new row's auth_id matches the JWT/header.
create policy users_select on users for select
  using (id = current_user_id());

create policy users_update on users for update
  using (id = current_user_id())
  with check (id = current_user_id());

create policy users_insert on users for insert
  with check (
    auth_id = coalesce(
      nullif(auth.jwt() ->> 'sub', ''),
      nullif(current_setting('request.headers', true)::json ->> 'x-dev-auth-id', '')
    )
  );

-- wallets / cards / transactions / facturas — owned by user_id.
create policy wallets_all on wallets for all
  using (user_id = current_user_id())
  with check (user_id = current_user_id());

create policy cards_all on cards for all
  using (user_id = current_user_id())
  with check (user_id = current_user_id());

create policy transactions_select on transactions for select
  using (user_id = current_user_id());
create policy transactions_insert on transactions for insert
  with check (user_id = current_user_id());
create policy transactions_update on transactions for update
  using (user_id = current_user_id())
  with check (user_id = current_user_id());

create policy facturas_all on facturas for all
  using (user_id = current_user_id())
  with check (user_id = current_user_id());

-- ─── send_internal: atomic two-leg transfer between Dolar users ───────────
-- Single SQL transaction: debit sender, credit recipient, insert two
-- transaction rows (send + receive). security definer because the recipient's
-- credit row would fail RLS for the sender otherwise.

create or replace function send_internal(
  p_to_user_id uuid,
  p_amount     numeric,
  p_note       text default null
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_from        uuid := current_user_id();
  v_from_name   text;
  v_to_name     text;
  v_to_color    text;
  v_send_id     uuid;
  v_updated     int;
begin
  if v_from is null then raise exception 'unauthorized'; end if;
  if p_amount <= 0 then raise exception 'invalid amount'; end if;
  if v_from = p_to_user_id then raise exception 'cannot send to self'; end if;

  -- Debit sender (with balance guard)
  update wallets
     set balance_usdc = balance_usdc - p_amount
   where user_id = v_from
     and balance_usdc >= p_amount;
  get diagnostics v_updated = row_count;
  if v_updated = 0 then raise exception 'insufficient balance'; end if;

  -- Credit recipient
  update wallets set balance_usdc = balance_usdc + p_amount where user_id = p_to_user_id;

  select display_name into v_from_name from users where id = v_from;
  select display_name, avatar_color into v_to_name, v_to_color from users where id = p_to_user_id;

  insert into transactions (user_id, type, amount_usd, status, counterparty_name, counterparty_color, description)
    values (v_from, 'send', -p_amount, 'completed', v_to_name, v_to_color, p_note)
    returning id into v_send_id;

  insert into transactions (user_id, type, amount_usd, status, counterparty_name, counterparty_color, description)
    values (p_to_user_id, 'receive', p_amount, 'completed', v_from_name, v_from, p_note);

  return v_send_id;
end;
$$;

grant execute on function send_internal(uuid, numeric, text) to anon, authenticated;

-- ─── bump_balance: atomic delta on the caller's wallet ────────────────────
-- Negative deltas are floor-clamped at zero (never go negative). All client-
-- side balance mutations should route through this — never read-modify-write.

create or replace function bump_balance(p_delta numeric) returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := current_user_id();
  v_new numeric;
begin
  if v_uid is null then raise exception 'unauthorized'; end if;
  update wallets
     set balance_usdc = greatest(0, balance_usdc + p_delta)
   where user_id = v_uid
   returning balance_usdc into v_new;
  if v_new is null then raise exception 'wallet not found'; end if;
  return v_new;
end;
$$;

grant execute on function bump_balance(numeric) to anon, authenticated;

-- ─── Realtime ──────────────────────────────────────────────────────────────
-- Publish transactions and wallets on the `supabase_realtime` publication so
-- the client can subscribe to row-level changes scoped by RLS.

alter publication supabase_realtime add table transactions;
alter publication supabase_realtime add table wallets;
