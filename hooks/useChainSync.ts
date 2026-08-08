/**
 * Polls Base Sepolia for new USDC Transfer events involving the user's
 * embedded wallet, every 15s while the app is foregrounded. Inserts new
 * events as Supabase `transactions` rows (which then realtime-flow into
 * the UI via useAppSync).
 *
 * Mounted once in app/_layout.tsx's InnerLayout, alongside useAppSync.
 */
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useEmbeddedEthereumWallet } from '@/lib/privy';
import { pollIncomingTransfers } from '@/lib/chain/poll';
import { useUserStore } from '@/lib/store/useUserStore';

const POLL_INTERVAL_MS = 15_000;

export function useChainSync() {
  const userRow = useUserStore((s) => s.user);
  const { wallets } = useEmbeddedEthereumWallet();
  const walletAddress = wallets[0]?.address as `0x${string}` | undefined;

  useEffect(() => {
    if (!walletAddress || !userRow?.id) return;

    let cancelled = false;
    const tick = async () => {
      if (cancelled) return;
      if (AppState.currentState !== 'active') return;
      try {
        await pollIncomingTransfers({
          walletAddress,
          userId: userRow.id,
        });
      } catch (err) {
        console.warn('[chain-sync] poll error:', err);
      }
    };

    tick();
    const id = setInterval(tick, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [walletAddress, userRow?.id]);
}
