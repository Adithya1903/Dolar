import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Wallet, Card } from '../api/types';
import { accrueYield } from '../api/mockApi';

interface WalletState {
  wallet: Wallet | null;
  card: Card | null;
  setWallet: (w: Wallet) => void;
  setCard: (c: Card) => void;
  setBalance: (b: number) => void;
  adjustBalance: (delta: number) => void;
  setYieldEnabled: (on: boolean) => void;
  freezeCard: (frozen: boolean) => void;
  /** Returns the yield gained between lastAccrualAt and now. Updates state. */
  tickYield: () => number;
  clear: () => void;
}

export const useWalletStore = create<WalletState>()(
  persist(
    (set, get) => ({
      wallet: null,
      card: null,
      setWallet: (wallet) => set({ wallet }),
      setCard: (card) => set({ card }),
      setBalance: (b) => {
        const w = get().wallet;
        if (!w) return;
        set({ wallet: { ...w, balanceUsdc: b } });
      },
      adjustBalance: (delta) => {
        const w = get().wallet;
        if (!w) return;
        set({ wallet: { ...w, balanceUsdc: w.balanceUsdc + delta } });
      },
      setYieldEnabled: (on) => {
        const w = get().wallet;
        if (!w) return;
        set({ wallet: { ...w, yieldEnabled: on, lastYieldAccrualAt: Date.now() } });
      },
      freezeCard: (frozen) => {
        const c = get().card;
        if (!c) return;
        set({ card: { ...c, status: frozen ? 'frozen' : 'active' } });
      },
      tickYield: () => {
        const w = get().wallet;
        if (!w || !w.yieldEnabled) return 0;
        const { newBalance, gained, nextAccrualAt } = accrueYield({
          balance: w.balanceUsdc,
          apy: w.apy,
          lastAccrualAt: w.lastYieldAccrualAt,
        });
        set({
          wallet: {
            ...w,
            balanceUsdc: newBalance,
            lastYieldAccrualAt: nextAccrualAt,
          },
        });
        return gained;
      },
      clear: () => set({ wallet: null, card: null }),
    }),
    {
      name: 'dolar.wallet',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
