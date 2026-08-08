-- 0002_dev_wipe.sql
-- Dev-only RPC: nuke a user's rows (users / wallets / cards / transactions /
-- facturas) by auth_id. Used by the home-screen "Reset everything" action.
--
-- security definer so RLS doesn't block the cascading delete; we still gate
-- on the caller matching the target via current_user_id().

create or replace function dev_wipe_user(target_auth_id text) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
begin
  select id into v_uid from users where auth_id = target_auth_id;
  if v_uid is null then return; end if;

  -- Caller must be the same user (no cross-user wipes).
  if current_user_id() is distinct from v_uid then
    raise exception 'unauthorized';
  end if;

  -- ON DELETE CASCADE on the foreign keys handles the rest.
  delete from users where id = v_uid;
end;
$$;

grant execute on function dev_wipe_user(text) to anon, authenticated;
