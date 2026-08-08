-- 0003_tx_hash.sql
-- Track on-chain tx hashes alongside Supabase rows.
-- Partial unique index: existing rows without a hash (mocked dev menu rows,
-- yield accruals, card spends) don't conflict with each other.

alter table transactions add column if not exists tx_hash text;

create unique index if not exists transactions_tx_hash_idx
  on transactions(tx_hash) where tx_hash is not null;
