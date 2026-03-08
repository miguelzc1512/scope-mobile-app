import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Commitment, Bucket, Income, CreditCard } from '../types';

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
  updateBucket: (id: string, bucket: Partial<Bucket>) => void;
  cards: CreditCard[];
  setCards: (cards: CreditCard[]) => void;
  addCard: (card: CreditCard) => void;
  updateCard: (card: CreditCard) => void;
  deleteCard: (id: string) => void;
}

const INITIAL_INCOMES: Income[] = [
  { id: '1', name: 'Sueldo Base', amount: 50000, frequency: 'monthly' }
];

const INITIAL_CARDS: CreditCard[] = [
  { id: '1', userId: 'user1', alias: 'Amex Platinum', color: 'card-silver', icon: 'amex', last4Digits: '1004', cutoffDay: 5, paymentDueDay: 20, limit: 150000, used: 45000, interestRate: 45 },
  { id: '2', userId: 'user1', alias: 'Santander Infinite', color: 'card-black-metal', icon: 'mastercard', last4Digits: '9211', cutoffDay: 12, paymentDueDay: 28, limit: 80000, used: 12000, interestRate: 52 },
  { id: '3', userId: 'user1', alias: 'Hey Banco Oro', color: 'card-gold', icon: 'visa', last4Digits: '4452', cutoffDay: 1, paymentDueDay: 15, limit: 35000, used: 28000, interestRate: 65 }
];

const INITIAL_COMMITMENTS: Commitment[] = [
  { id: '1', name: 'MacBook Pro M3', type: 'debt', monthlyAmount: 4500, totalAmount: 54000, interestRate: 0, startDate: new Date('2023-11-01'), totalMonths: 12, active: true, cardId: '1' },
  { id: '2', name: 'Netflix Premium', type: 'subscription', monthlyAmount: 299, startDate: new Date(), totalMonths: 999, active: true, cardId: '2' },
  { id: '3', name: 'Xbox Series X', type: 'debt', monthlyAmount: 1100, totalAmount: 13200, interestRate: 0, startDate: new Date('2024-01-15'), totalMonths: 12, active: true, cardId: '1' },
];

const INITIAL_BUCKETS: Bucket[] = [
  { id: 'b1', name: 'Ej. Fondo de Emergencia', percentage: 40, color: 'bg-blue-500' },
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
      updateBucket: (id, bucketData) => set((state) => ({
        buckets: state.buckets.map((b) => (b.id === id ? { ...b, ...bucketData } : b))
      })),
      cards: INITIAL_CARDS,
      setCards: (cards) => set({ cards }),
      addCard: (card) => set((state) => ({ cards: [...state.cards, { ...card, id: card.id || Date.now().toString() }] })),
      updateCard: (card) => set((state) => ({ cards: state.cards.map(c => c.id === card.id ? card : c) })),
      deleteCard: (id) => set((state) => ({ cards: state.cards.filter(c => c.id !== id) })),
    }),
    {
      name: 'scope-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export const getTotalIncome = (incomes: Income[]) => incomes.reduce((sum, i) => sum + i.amount, 0);
