import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaction } from '../api/types';

interface TxState {
  transactions: Transaction[];
  setAll: (txs: Transaction[]) => void;
  prepend: (tx: Transaction) => void;
  /** Insert if new, otherwise update — used by realtime INSERT/UPDATE events. */
  upsert: (tx: Transaction) => void;
  clear: () => void;
}

export const useTransactionsStore = create<TxState>()(
  persist(
    (set) => ({
      transactions: [],
      setAll: (transactions) => set({ transactions }),
      prepend: (tx) =>
        set((s) =>
          s.transactions.find((t) => t.id === tx.id)
            ? s
            : { transactions: [tx, ...s.transactions] },
        ),
      upsert: (tx) =>
        set((s) => {
          const idx = s.transactions.findIndex((t) => t.id === tx.id);
          if (idx === -1) {
            // Insert in time order (newest first)
            const merged = [tx, ...s.transactions];
            merged.sort((a, b) => b.createdAt - a.createdAt);
            return { transactions: merged };
          }
          const next = s.transactions.slice();
          next[idx] = tx;
          return { transactions: next };
        }),
      clear: () => set({ transactions: [] }),
    }),
    {
      name: 'dolar.transactions',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
