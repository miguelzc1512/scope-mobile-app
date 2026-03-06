import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AppState {
  isGhostMode: boolean;
  toggleGhostMode: () => void;
  language: 'es' | 'en';
  setLanguage: (lang: 'es' | 'en') => void;
  primaryIncome: number;
  setPrimaryIncome: (amount: number) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      isGhostMode: false,
      toggleGhostMode: () => set((state) => ({ isGhostMode: !state.isGhostMode })),
      language: 'es',
      setLanguage: (lang) => set({ language: lang }),
      primaryIncome: 50000,
      setPrimaryIncome: (amount) => set({ primaryIncome: amount }),
    }),
    {
      name: 'scope-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
