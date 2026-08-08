/**
 * Hooks-only component. Mount once near the root, INSIDE <PrivyProvider>.
 *
 * Responsibilities:
 *   1. Push the latest Privy access token into the module-level cache so
 *      lib/supabase.ts can mint Supabase JWTs from outside React.
 *   2. Bump Realtime auth — Realtime doesn't use the accessToken callback,
 *      so we explicitly call supabase.realtime.setAuth(<minted token>).
 *   3. On Privy logout: clear caches and reset Realtime auth.
 *   4. Re-sync every 30 minutes so the cached Privy token doesn't go stale.
 */
import { useEffect } from 'react';
import { usePrivy } from '@privy-io/expo';
import { setCachedPrivyAccessToken } from '@/lib/privy';
import {
  supabase,
  clearSupabaseTokenCache,
  SUPABASE_URL,
  SUPABASE_ANON,
} from '@/lib/supabase';

export function SupabaseSessionBridge() {
  const { user, isReady, getAccessToken } = usePrivy();

  useEffect(() => {
    if (!isReady) return;

    let cancelled = false;

    const sync = async () => {
      if (user) {
        const token = await getAccessToken();
        if (cancelled) return;
        setCachedPrivyAccessToken(token);

        try {
          const res = await fetch(
            `${SUPABASE_URL}/functions/v1/privy-session`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                apikey: SUPABASE_ANON,
              },
              body: JSON.stringify({ privyToken: token }),
            },
          );
          if (res.ok) {
            const { supabaseToken } = await res.json();
            if (!cancelled) supabase.realtime.setAuth(supabaseToken);
          } else {
            console.warn(
              '[bridge] realtime auth bump failed',
              res.status,
              await res.text().catch(() => ''),
            );
          }
        } catch (err) {
          console.warn('[bridge] realtime auth bump threw', err);
        }
      } else {
        setCachedPrivyAccessToken(null);
        clearSupabaseTokenCache();
        supabase.realtime.setAuth('');
      }
    };

    sync();

    const id = setInterval(sync, 30 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [user, isReady, getAccessToken]);

  return null;
}
