import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../api/types';
import { clearDevAuthId } from '../devAuth';

interface UserState {
  user: User | null;
  hydrated: boolean;
  setUser: (u: User) => void;
  clear: () => void;
  setHydrated: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user: null,
      hydrated: false,
      setUser: (user) => set({ user }),
      clear: () => {
        clearDevAuthId();
        set({ user: null });
      },
      setHydrated: () => set({ hydrated: true }),
    }),
    {
      name: 'dolar.user',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    },
  ),
);
