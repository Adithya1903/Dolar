/**
 * Dev-only auth_id holder.
 *
 * The Supabase client (lib/supabase.ts) uses this to inject an
 * `x-dev-auth-id` header on every request. The Postgres `current_user_id()`
 * function reads this header when no JWT is present, so RLS works against a
 * synthetic user identity during development.
 *
 * Step 2 (Privy): replace `setDevAuthId` calls with Privy's user.id, and
 * remove the header injection in lib/supabase.ts in favor of an
 * `Authorization: Bearer <privy-jwt>` header that supabase will already pick up.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'dolar.devAuthId';

let current: string | null = null;
let loaded = false;
let loadPromise: Promise<void> | null = null;

export function setDevAuthId(id: string) {
  current = id;
  // fire and forget — persist for next launch
  AsyncStorage.setItem(KEY, id).catch(() => {});
}

export function getDevAuthId(): string | null {
  return current;
}

export async function loadDevAuthId(): Promise<string | null> {
  if (loaded) return current;
  if (!loadPromise) {
    loadPromise = AsyncStorage.getItem(KEY).then((v) => {
      if (v) current = v;
      loaded = true;
    });
  }
  await loadPromise;
  return current;
}

export async function clearDevAuthId() {
  current = null;
  await AsyncStorage.removeItem(KEY).catch(() => {});
}
