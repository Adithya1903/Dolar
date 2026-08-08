import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCachedPrivyAccessToken } from './privy';

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
export const SUPABASE_ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

if (!SUPABASE_URL || !SUPABASE_ANON) {
  console.warn('[supabase] Missing EXPO_PUBLIC_SUPABASE_URL/ANON_KEY in env.');
}

/**
 * accessToken pipeline:
 *   1. PostgREST/Realtime call asks for a token.
 *   2. We hand back the cached Supabase JWT if it has >60s of life left.
 *   3. Otherwise we POST the cached Privy JWT to /functions/v1/privy-session,
 *      which returns a fresh HS256-signed Supabase JWT (exp = 1h).
 *   4. Concurrent callers share one in-flight fetch (`inflightFetch`).
 */
let cachedSupabaseJwt: { token: string; expiresAt: number } | null = null;
let inflightFetch: Promise<string | null> | null = null;

async function fetchSupabaseTokenFromEdge(privyJwt: string): Promise<string | null> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/privy-session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON,
    },
    body: JSON.stringify({ privyToken: privyJwt }),
  });
  if (!res.ok) {
    console.warn(
      '[privy-session] failed',
      res.status,
      await res.text().catch(() => ''),
    );
    return null;
  }
  const { supabaseToken, expiresInSec } = await res.json();
  cachedSupabaseJwt = {
    token: supabaseToken,
    expiresAt: Date.now() + expiresInSec * 1000,
  };
  return supabaseToken;
}

async function getSupabaseToken(): Promise<string | null> {
  if (cachedSupabaseJwt && cachedSupabaseJwt.expiresAt > Date.now() + 60_000) {
    return cachedSupabaseJwt.token;
  }
  const privyJwt = getCachedPrivyAccessToken();
  if (!privyJwt) return null;

  if (inflightFetch) return inflightFetch;
  inflightFetch = fetchSupabaseTokenFromEdge(privyJwt).finally(() => {
    inflightFetch = null;
  });
  return inflightFetch;
}

export function clearSupabaseTokenCache() {
  cachedSupabaseJwt = null;
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
  accessToken: async () => (await getSupabaseToken()) ?? null,
});
