/**
 * App-mount sync layer.
 *
 * Hydrates Zustand stores from Supabase on launch, then subscribes to
 * realtime row changes (transactions + wallets) for the current user.
 *
 * Stores stay as the canonical client-side cache. Supabase is the source of
 * truth — every mutation is a DB write that we then mirror locally (either
 * directly after the write, or via the realtime channel for cross-device
 * propagation).
 */
import { useEffect } from 'react';
import { supabase } from '../supabase';
import { loadDevAuthId, getDevAuthId } from '../devAuth';
import {
  getWallet,
  getCard,
  getTransactions,
  rowToTx,
} from '../api/mockApi';
import { useUserStore } from './useUserStore';
import { useWalletStore } from './useWalletStore';
import { useTransactionsStore } from './useTransactionsStore';

export function useAppSync() {
  const user = useUserStore((s) => s.user);
  const userHydrated = useUserStore((s) => s.hydrated);

  useEffect(() => {
    if (!userHydrated) return;
    let cancelled = false;
    let txChannel: ReturnType<typeof supabase.channel> | null = null;
    let walletChannel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      // Make sure devAuthId is loaded before any Supabase call.
      await loadDevAuthId();
      if (!getDevAuthId() || !user) return;

      try {
        const [wallet, card, txs] = await Promise.all([
          getWallet(),
          getCard(),
          getTransactions(),
        ]);
        if (cancelled) return;
        if (wallet) useWalletStore.getState().setWallet(wallet);
        if (card) useWalletStore.getState().setCard(card);
        useTransactionsStore.getState().setAll(txs);
      } catch (e) {
        console.warn('[sync] hydrate failed', e);
      }

      if (cancelled || !user) return;

      // Realtime: transactions for this user
      txChannel = supabase
        .channel(`tx:${user.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'transactions',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            if (payload.eventType === 'DELETE') return;
            const tx = rowToTx(payload.new);
            useTransactionsStore.getState().upsert(tx);
          },
        )
        .subscribe();

      // Realtime: wallet — recompute balance from authoritative row
      walletChannel = supabase
        .channel(`wallet:${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'wallets',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            const w = useWalletStore.getState().wallet;
            const next = payload.new as any;
            if (!w) return;
            useWalletStore.getState().setWallet({
              ...w,
              balanceUsdc: Number(next.balance_usdc),
              yieldEnabled: next.yield_enabled,
              apy: Number(next.apy),
              lastYieldAccrualAt: new Date(next.last_yield_accrual_at).getTime(),
            });
          },
        )
        .subscribe();
    })();

    return () => {
      cancelled = true;
      if (txChannel) supabase.removeChannel(txChannel);
      if (walletChannel) supabase.removeChannel(walletChannel);
    };
  }, [user?.id, userHydrated]);
}
