import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Commitment, Bucket, Income } from '../types';

interface AppState {
  isGhostMode: boolean;
  toggleGhostMode: () => void;
  language: 'es' | 'en';
  setLanguage: (lang: 'es' | 'en') => void;
  incomes: Income[];
  setIncomes: (incomes: Income[]) => void;
  addIncome: (income: Income) => void;
  updateIncome: (income: Income) => void;
  deleteIncome: (id: string) => void;
  currentPlan: 'Gratis' | 'Pro' | 'Elite';
  setCurrentPlan: (plan: 'Gratis' | 'Pro' | 'Elite') => void;
  commitments: Commitment[];
  addCommitment: (commitment: Commitment) => void;
  updateCommitment: (commitment: Commitment) => void;
  deleteCommitment: (id: string) => void;
  buckets: Bucket[];
  setBuckets: (buckets: Bucket[]) => void;
  updateBucket: (id: string, percentage: number) => void;
}

const INITIAL_INCOMES: Income[] = [
  { id: '1', name: 'Sueldo Base', amount: 50000, frequency: 'monthly' }
];

const INITIAL_COMMITMENTS: Commitment[] = [
  { id: '1', name: 'MacBook Pro M3', type: 'debt', monthlyAmount: 4500, totalAmount: 54000, interestRate: 0, startDate: new Date('2023-11-01'), totalMonths: 12, active: true, cardId: 'c1' },
  { id: '2', name: 'Netflix Premium', type: 'subscription', monthlyAmount: 299, startDate: new Date(), totalMonths: 999, active: true, cardId: 'c2' },
  { id: '3', name: 'Xbox Series X', type: 'debt', monthlyAmount: 1100, totalAmount: 13200, interestRate: 0, startDate: new Date('2024-01-15'), totalMonths: 12, active: true, cardId: 'c1' },
];

const INITIAL_BUCKETS: Bucket[] = [
  { id: 'b1', name: 'Fondo de Emergencia', percentage: 40, color: 'bg-blue-500' },
  { id: 'b2', name: 'Viajes', percentage: 30, color: 'bg-purple-500' },
  { id: 'b3', name: 'Inversión', percentage: 20, color: 'bg-emerald-500' },
  { id: 'b4', name: 'Gaming', percentage: 10, color: 'bg-amber-500' },
];

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      isGhostMode: false,
      toggleGhostMode: () => set((state) => ({ isGhostMode: !state.isGhostMode })),
      language: 'es',
      setLanguage: (lang) => set({ language: lang }),
      incomes: INITIAL_INCOMES,
      setIncomes: (incomes) => set({ incomes }),
      addIncome: (income) => set((state) => ({ incomes: [...state.incomes, { ...income, id: income.id || Date.now().toString() }] })),
      updateIncome: (income) => set((state) => ({ incomes: state.incomes.map(i => i.id === income.id ? income : i) })),
      deleteIncome: (id) => set((state) => ({ incomes: state.incomes.filter(i => i.id !== id) })),
      currentPlan: 'Pro', // Default based on mockup
      setCurrentPlan: (plan) => set({ currentPlan: plan }),
      commitments: INITIAL_COMMITMENTS,
      addCommitment: (commitment) => set((state) => ({
        commitments: [...state.commitments, { ...commitment, id: commitment.id || Date.now().toString(), active: true }]
      })),
      updateCommitment: (commitment) => set((state) => ({
        commitments: state.commitments.map((c) => (c.id === commitment.id ? commitment : c))
      })),
      deleteCommitment: (id) => set((state) => ({
        commitments: state.commitments.filter((c) => c.id !== id)
      })),
      buckets: INITIAL_BUCKETS,
      setBuckets: (buckets) => set({ buckets }),
      updateBucket: (id, percentage) => set((state) => ({
        buckets: state.buckets.map((b) => (b.id === id ? { ...b, percentage } : b))
      })),
    }),
    {
      name: 'scope-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export const getTotalIncome = (incomes: Income[]) => incomes.reduce((sum, i) => sum + i.amount, 0);
