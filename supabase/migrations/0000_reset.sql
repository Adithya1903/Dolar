-- Drop any prior Dolar tables/functions before re-running 0001_init.sql.
-- Safe to run on a fresh project (everything is IF EXISTS).

drop function if exists send_internal(uuid, numeric, text) cascade;
drop function if exists bump_balance(numeric) cascade;
drop function if exists current_user_id() cascade;

drop table if exists facturas     cascade;
drop table if exists transactions cascade;
drop table if exists cards        cascade;
drop table if exists wallets      cascade;
drop table if exists users        cascade;
