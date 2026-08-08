import { usePrivy } from '@privy-io/expo';

export {
  usePrivy,
  useLoginWithEmail,
  useEmbeddedEthereumWallet,
} from '@privy-io/expo';

/**
 * Cached Privy access token. Updated by SupabaseSessionBridge inside React,
 * read by lib/supabase.ts (outside React) when minting Supabase JWTs.
 */
let cachedPrivyToken: string | null = null;

export function setCachedPrivyAccessToken(token: string | null) {
  cachedPrivyToken = token;
}

export function getCachedPrivyAccessToken(): string | null {
  return cachedPrivyToken;
}
