import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NotificationService } from '../services/notifications/NotificationService';
import { Commitment, Bucket, Income, CreditCard, Group } from '../types';
import { auth, db } from '../services/firebase/firebase';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  getDocs,
  writeBatch
} from 'firebase/firestore';

export interface NotificationPreferences {
  hub: boolean;
  cards: boolean;
  planner: boolean;
  monthlySummary: boolean;
}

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
  billingCycle: 'monthly' | 'yearly' | null;
  expirationDate: string | null;
  setCurrentPlan: (plan: 'Gratis' | 'Pro' | 'Elite') => void;
  isSubscriptionModalOpen: boolean;
  setSubscriptionModalOpen: (open: boolean) => void;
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
  groups: Group[];
  setGroups: (groups: Group[]) => void;
  addGroup: (group: Group) => void;
  updateGroup: (group: Group) => void;
  deleteGroup: (id: string) => void;
  deleteExpense: (id: string, groupId: string) => void;
  // Auth state
  user: any | null;
  isAuthenticated: boolean;
  setUser: (user: any | null) => void;
  logout: () => Promise<void>;
  syncData: (userId: string) => Promise<() => void>;
  persistIncome: () => Promise<void>;
  persistCard: (card: CreditCard) => Promise<void>;
  persistCommitment: (commitment: Commitment) => Promise<void>;
  persistBucket: () => Promise<void>;
  persistGroup: (group: Group) => Promise<void>;
  deleteFromFirestore: (collectionName: string, id: string) => Promise<void>;
  applyExtraPayment: (amount: number, strategy: 'snowball' | 'avalanche') => void;
  removeExtraPayment: (commitmentId: string, paymentId: string) => void;
  isBiometricsEnabled: boolean;
  setBiometricsEnabled: (enabled: boolean) => void;
  isOnboardingCompleted: boolean;
  isWelcomeOverlayVisible: boolean;
  setWelcomeOverlayVisible: (visible: boolean) => void;
  firstName: string;
  lastName: string;
  email: string; // Add email here
  completeOnboarding: (data: { firstName: string, lastName: string, source: string, purpose: string }) => Promise<void>;
  markOnboardingComplete: (firstName: string, lastName: string) => void;
  purgeUserData: (userId?: string) => Promise<void>;
  notificationPreferences: NotificationPreferences;
  updateNotificationPreferences: (prefs: Partial<NotificationPreferences>) => Promise<void>;
  guideStep: 'settings' | 'income_manager' | 'add_income' | 'scroll_to_commitments' | 'add_commitment' | 'nav_cards' | 'add_card' | 'nav_calendar' | 'nav_planner' | 'nav_hub' | 'commitment_form' | 'commitment_save' | null;
  setGuideStep: (step: 'settings' | 'income_manager' | 'add_income' | 'scroll_to_commitments' | 'add_commitment' | 'nav_cards' | 'add_card' | 'nav_calendar' | 'nav_planner' | 'nav_hub' | 'commitment_form' | 'commitment_save' | null) => void;
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  // Subscriptions
  isPremium: boolean;
  activeEntitlements: string[];
  hasSeenTutorial: boolean;
  skipTutorial: () => Promise<void>;
  completeTutorial: () => Promise<void>;
  refreshSubscription: (customerInfo?: any) => Promise<void>;
}

// Initial data is now empty to avoid mocks
const INITIAL_INCOMES: Income[] = [];
const INITIAL_CARDS: CreditCard[] = [];
const INITIAL_COMMITMENTS: Commitment[] = [];
const INITIAL_BUCKETS: Bucket[] = [];
const INITIAL_GROUPS: Group[] = [];

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      isGhostMode: false,
      toggleGhostMode: () => set((state) => ({ isGhostMode: !state.isGhostMode })),
      language: 'es',
      setLanguage: (lang) => set({ language: lang }),
      isBiometricsEnabled: false,
      setBiometricsEnabled: (enabled: boolean) => set({ isBiometricsEnabled: enabled }),
      isOnboardingCompleted: false, // Default to false for new users
      isWelcomeOverlayVisible: false,
      setWelcomeOverlayVisible: (visible) => set({ isWelcomeOverlayVisible: visible }),
      firstName: '',
      lastName: '',
      email: '', // Initialize email
      notificationPreferences: {
        hub: true,
        cards: true,
        planner: true,
        monthlySummary: true,
      },
      guideStep: null,
      setGuideStep: (step) => set({ guideStep: step }),
      hasSeenTutorial: false,
      skipTutorial: async () => {
        set({ guideStep: null, hasSeenTutorial: true });
        const user = get().user;
        if (user?.uid) {
          await setDoc(doc(db, 'users', user.uid), {
            hasSeenTutorial: true
          }, { merge: true });
        }
      },
      completeTutorial: async () => {
        set({ guideStep: null, hasSeenTutorial: true });
        const user = get().user;
        if (user?.uid) {
          await setDoc(doc(db, 'users', user.uid), {
            hasSeenTutorial: true
          }, { merge: true });
        }
      },
      hasHydrated: false,
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      isPremium: false,
      currentPlan: 'Gratis',
      billingCycle: null,
      expirationDate: null,
      activeEntitlements: [],
      refreshSubscription: async (customerInfo?: any) => {
        const { SubscriptionService } = await import('../services/purchases/SubscriptionService');
        const { entitlements, billingCycle, expirationDate } = customerInfo 
          ? SubscriptionService.parseCustomerInfo(customerInfo)
          : await SubscriptionService.checkEntitlements();
        
        const isPremium = entitlements.length > 0;
        
        // Determine plan based on highest entitlement
        let plan: 'Gratis' | 'Pro' | 'Elite' = 'Gratis';
        if (entitlements.includes('elite')) {
          plan = 'Elite';
        } else if (entitlements.includes('pro')) {
          plan = 'Pro';
        }

        const currentLocalPlan = get().currentPlan;
        
        // Fix para entorno de desarrollo/sandbox: Las suscripciones de prueba expiran en minutos/horas.
        // Esto evita volver a ser "Gratis" por expiración artificial de Sandbox mientras el dev prueba la app.
        if (plan === 'Gratis' && currentLocalPlan !== 'Gratis' && __DEV__) {
            console.log("🟢 DEBUG: Ignorando downgrade artificial a 'Gratis' en modo DEV.");
            plan = currentLocalPlan;
        }

        set({ 
          isPremium: plan !== 'Gratis', 
          activeEntitlements: entitlements,
          currentPlan: plan,
          billingCycle,
          expirationDate
        });

        // Sync to Firebase
        const user = get().user;
        if (user?.uid) {
          try {
            const planMap: any = { 'Gratis': 'free', 'Pro': 'pro', 'Elite': 'elite' };
            const firestorePlan = planMap[plan] || 'free';
            console.log(`DEBUG: Syncing to Firestore for user ${user.uid}:`, {
              plan: firestorePlan,
              billing_cycle: billingCycle,
              expiration_date: expirationDate
            });
            
            await setDoc(doc(db, 'users', user.uid), {
              plan: firestorePlan,
              billing_cycle: billingCycle || null,
              expiration_date: expirationDate || null
            }, { merge: true });
            console.log('✅ Subscription successfully synced to Firestore');
          } catch (error) {
            console.error('❌ Error syncing subscription to Firestore:', error);
          }
        } else {
          console.warn('DEBUG: Cannot sync subscription - No user UID in store');
        }
      },
      updateNotificationPreferences: async (prefs) => {
        const newPrefs = { ...get().notificationPreferences, ...prefs };
        set({ notificationPreferences: newPrefs });

        const user = get().user;
        if (user?.uid) {
          await setDoc(doc(db, 'users', user.uid), {
            notificationPreferences: newPrefs
          }, { merge: true });
        }
      },
      incomes: INITIAL_INCOMES,
      setIncomes: (incomes) => set({ incomes }),
      addIncome: (income) => {
        const { incomes, currentPlan } = get();
        const { PLAN_LIMITS } = require('../utils/planLimits');
        if (incomes.length >= PLAN_LIMITS[currentPlan].maxIngresos) {
          return; // Límite por plan
        }
        const id = income.id || Date.now().toString();
        const newIncome = { ...income, id };
        set((state) => ({ incomes: [...state.incomes, newIncome] }));
        get().persistIncome();
      },
      updateIncome: (income) => {
        set((state) => ({ incomes: state.incomes.map(i => i.id === income.id ? income : i) }));
        get().persistIncome();
      },
      deleteIncome: (id) => {
        set((state) => ({ incomes: state.incomes.filter(i => i.id !== id) }));
        get().deleteFromFirestore('incomes', id);
      },
      setCurrentPlan: async (plan) => {
        set({ currentPlan: plan, billingCycle: null, expirationDate: null });

        const user = get().user;
        if (user?.uid) {
          const planMap: any = { 'Gratis': 'free', 'Pro': 'pro', 'Elite': 'elite' };
          await setDoc(doc(db, 'users', user.uid), {
            plan: planMap[plan] || 'free'
          }, { merge: true });
        }
      },
      isSubscriptionModalOpen: false,
      setSubscriptionModalOpen: (open) => set({ isSubscriptionModalOpen: open }),
      commitments: INITIAL_COMMITMENTS,
      addCommitment: (commitment) => {
        const id = commitment.id || Date.now().toString();
        const newCommitment = { ...commitment, id, active: true };
        set((state) => ({ commitments: [...state.commitments, newCommitment] }));
        get().persistCommitment(newCommitment);
      },
      updateCommitment: (commitment) => {
        set((state) => ({
          commitments: state.commitments.map((c) => (c.id === commitment.id ? commitment : c))
        }));
        get().persistCommitment(commitment);
      },
      deleteCommitment: (id) => {
        set((state) => ({
          commitments: state.commitments.filter((c) => c.id !== id)
        }));
        get().deleteFromFirestore('commitments', id);
      },
      buckets: INITIAL_BUCKETS,
      setBuckets: (buckets) => {
        set({ buckets });
        get().persistBucket();
      },
      updateBucket: (id, bucketData) => {
        set((state) => ({
          buckets: state.buckets.map((b) => {
            if (b.id === id) {
              const updated = { ...b, ...bucketData };
              // Check for 80% threshold alert
              if (updated.percentage >= 80 && (b.percentage < 80)) {
                NotificationService.sendBucketAlert(updated.name, updated.percentage);
              }
              return updated;
            }
            return b;
          })
        }));
        get().persistBucket();
      },
      cards: INITIAL_CARDS,
      setCards: (cards) => set({ cards }),
      addCard: (card) => {
        const id = card.id || Date.now().toString();
        const newCard = { ...card, id };
        set((state) => ({ cards: [...state.cards, newCard] }));
        get().persistCard(newCard);
        NotificationService.scheduleCardNotifications(newCard);
      },
      updateCard: (card) => {
        set((state) => ({ cards: state.cards.map(c => c.id === card.id ? card : c) }));
        get().persistCard(card);
        NotificationService.scheduleCardNotifications(card);
      },
      deleteCard: (id) => {
        set((state) => ({ cards: state.cards.filter(c => c.id !== id) }));
        get().deleteFromFirestore('cards', id);
      },
      applyExtraPayment: (amount, strategy) => {
        const { commitments, updateCommitment, cards } = get();
        const debts = commitments.filter(c => c.type === 'debt' && c.active !== false);

        if (debts.length === 0) return;

        // Sorting logic consistent with planner.tsx
        const sorted = [...debts].sort((a, b) => {
          if (strategy === 'snowball') {
            return (a.totalAmount || 0) - (b.totalAmount || 0);
          } else {
            const cardA = cards.find(c => c.id === a.cardId);
            const cardB = cards.find(c => c.id === b.cardId);
            const rateA = cardA?.interestRate || a.interestRate || 0;
            const rateB = cardB?.interestRate || b.interestRate || 0;
            return rateB - rateA;
          }
        });

        const target = sorted[0];
        const extraP = {
          id: Date.now().toString(),
          amount: amount,
          date: new Date().toISOString()
        };

        const updatedCommitment = {
          ...target,
          totalAmount: Math.max(0, (target.totalAmount || 0) - amount),
          paymentHistory: [...(target.paymentHistory || []), extraP],
          totalAmountPaid: (target.totalAmountPaid || 0) + amount
        };

        updateCommitment(updatedCommitment);
      },
      removeExtraPayment: (commitmentId, paymentId) => {
        const { commitments, updateCommitment } = get();
        const target = commitments.find(c => c.id === commitmentId);

        if (!target || !target.paymentHistory) return;

        const paymentToRemove = target.paymentHistory.find(p => p.id === paymentId);
        if (!paymentToRemove) return;

        const updatedCommitment = {
          ...target,
          totalAmount: (target.totalAmount || 0) + paymentToRemove.amount,
          paymentHistory: target.paymentHistory.filter(p => p.id !== paymentId),
          totalAmountPaid: Math.max(0, (target.totalAmountPaid || 0) - paymentToRemove.amount)
        };

        updateCommitment(updatedCommitment);
      },
      groups: INITIAL_GROUPS,
      setGroups: (groups) => set({ groups }),
      addGroup: (group: Group) => {
        const { groups, currentPlan } = get();
        const { PLAN_LIMITS } = require('../utils/planLimits');
        if (groups.length >= PLAN_LIMITS[currentPlan].maxGroups) return;
        console.log("🏪 Store: Adding group", group.name);
        const id = group.id || Date.now().toString();
        const newGroup = { ...group, id };
        set((state) => ({ groups: [...state.groups, newGroup] }));
        get().persistGroup(newGroup);
      },
      updateGroup: (group: Group) => {
        console.log("🏪 Store: Updating group", group.id, group.name);
        set((state) => ({
          groups: state.groups.map((g) => (g.id === group.id ? group : g))
        }));
        get().persistGroup(group);
      },
      deleteGroup: (id: string) => {
        console.log("🏪 Store: Deleting group", id);
        set((state) => ({
          groups: state.groups.filter((g) => g.id !== id)
        }));
        get().deleteFromFirestore('groups', id);
      },
      deleteExpense: (id: string, groupId: string) => {
        console.log("🏪 Store: Deleting expense", id, "from group", groupId);
        // Local update
        set((state) => ({
          groups: state.groups.map(g => {
            if (g.id === groupId) {
              return {
                ...g,
                expenses: g.expenses?.filter(e => e.id !== id)
              };
            }
            return g;
          })
        }));
        // Firestore update
        get().deleteFromFirestore('expenses', id);
      },
      // Auth implementation
      user: null,
      isAuthenticated: false,
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      logout: async () => {
        // Cleanup notifications before signing out
        const { user } = useAppStore.getState();
        if (user?.uid) {
          await NotificationService.unregisterPushToken(user.uid);
        }
        await NotificationService.cancelAllNotifications();

        auth.signOut().catch(() => {});
        
        // Explicitly clear persistent storage to avoid re-hydration issues entirely
        // We clear both possible keys to be 100% sure
        AsyncStorage.removeItem('scope-storage').catch(() => {});
        AsyncStorage.removeItem('scope-app-storage').catch(() => {});
        
        // Also tell the persistence middleware to clear its internal state if possible
        useAppStore.persist?.clearStorage();
        
        set({
          user: null,
          isAuthenticated: false,
          isOnboardingCompleted: false,
          isWelcomeOverlayVisible: false,
          firstName: '',
          lastName: '',
          email: '', // Add email to reset
          currentPlan: 'Gratis',
          guideStep: null,
          hasSeenTutorial: false,
          incomes: [],
          cards: [],
          commitments: [],
          buckets: [],
          groups: []
        });
      },

      // Firestore Sync Helpers
      syncData: async (userId: string) => {
        if (!userId) return () => { };

        // 1. Sync User Document
        const userDocUnsub = onSnapshot(doc(db, 'users', userId), (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data();
            if (data.incomes) set({ incomes: data.incomes });
            if (data.buckets) set({ buckets: data.buckets });
            if (data.language) set({ language: data.language });
            if (data.firstName) set({ firstName: data.firstName });
            if (data.lastName) set({ lastName: data.lastName });
            if (data.notificationPreferences) set({ notificationPreferences: data.notificationPreferences });
            if (data.hasSeenTutorial !== undefined) set({ hasSeenTutorial: data.hasSeenTutorial });
            const onboardingFlag = data.isOnboardingComplete ?? data.onboarding?.completed;
            if (onboardingFlag !== undefined) {
              // Only auto-sync completion status if we're not currently showing the welcome overlay
              // to prevent premature unmounting of the OnboardingScreen
              if (!get().isWelcomeOverlayVisible) {
                set({ isOnboardingCompleted: onboardingFlag });
              }
            } else {
              // Si el campo de onboarding falta en Firestore, NO inferimos completitud
              // a partir de incomes.length > 0 porque puede brincarse el proceso incorrectamente.
            }
            if (data.plan) {
              const planMap: any = { 'free': 'Gratis', 'pro': 'Pro', 'elite': 'Elite' };
              const currentPlan = planMap[data.plan] || 'Gratis';
              set({ 
                currentPlan,
                billingCycle: data.billing_cycle || null,
                expirationDate: data.expiration_date || null,
                isPremium: currentPlan !== 'Gratis'
              });
            }
          } else {
            // Document doesn't exist yet -> New user
            set({ isOnboardingCompleted: false });
          }
        });

        // 2. Sync Credit Cards
        const cardsQuery = query(collection(db, 'creditCards'), where('userId', '==', userId));
        const cardsUnsub = onSnapshot(cardsQuery, (snapshot) => {
          const cards = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as CreditCard[];
          set({ cards });
        });

        // 3. Sync Commitments
        const commitmentsQuery = query(collection(db, 'commitments'), where('userId', '==', userId));
        const commitmentsUnsub = onSnapshot(commitmentsQuery, (snapshot) => {
          const commitments = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
              ...data,
              id: doc.id,
              startDate: data.startDate?.toDate ? data.startDate.toDate() : new Date(data.startDate)
            };
          }) as Commitment[];
          set({ commitments });
        });

        // 4. Sync Groups (Root collection)
        const groupsQuery = query(collection(db, 'groups'), where('members', 'array-contains', userId));
        const groupsUnsub = onSnapshot(groupsQuery, (snapshot) => {
          const fetchedGroups = snapshot.docs.map(doc => ({
            ...doc.data(),
            id: doc.id,
            createdAt: doc.data().createdAt?.toDate?.() || new Date(),
          })) as Group[];

          set({ groups: fetchedGroups });
        });


        return () => {
          userDocUnsub();
          cardsUnsub();
          commitmentsUnsub();
          groupsUnsub();
        };
      },

      completeOnboarding: async (data) => {
        const user = get().user;
        if (!user?.uid) return;

        const onboardingData = {
          completed: true,
          source: data.source,
          purpose: data.purpose,
          completedAt: new Date().toISOString()
        };

        await setDoc(doc(db, 'users', user.uid), {
          firstName: data.firstName,
          lastName: data.lastName,
          email: user.email,
          onboarding: onboardingData,
          isOnboardingComplete: true
        }, { merge: true });
        // Does NOT set isOnboardingCompleted — caller shows welcome screen first
      },

      markOnboardingComplete: (firstName, lastName) => {
        set({ 
          isOnboardingCompleted: true, 
          isWelcomeOverlayVisible: false,
          firstName, 
          lastName 
        });
      },

      // Firestore Persisters
      persistIncome: async () => {
        const user = get().user;
        if (!user?.uid) return;
        const incomes = get().incomes;
        await setDoc(doc(db, 'users', user.uid), { incomes }, { merge: true });
      },
      persistBucket: async () => {
        const user = get().user;
        if (!user?.uid) return;
        const buckets = get().buckets;
        await setDoc(doc(db, 'users', user.uid), { buckets }, { merge: true });
      },
      persistCard: async (card: CreditCard) => {
        const user = get().user;
        if (!user?.uid || !card.id) return;
        const data: any = { ...card, userId: user.uid };
        
        // Remove undefined keys
        Object.keys(data).forEach(key => data[key] === undefined && delete data[key]);
        
        await setDoc(doc(db, 'creditCards', card.id), data);
      },
      persistCommitment: async (commitment: Commitment) => {
        const user = get().user;
        if (!user?.uid || !commitment.id) return;
        
        // Ensure no undefined values reach Firestore
        const data: any = {
          ...commitment,
          userId: user.uid,
          startDate: commitment.startDate instanceof Date ? commitment.startDate : new Date(commitment.startDate)
        };

        // Remove undefined keys
        Object.keys(data).forEach(key => data[key] === undefined && delete data[key]);

        await setDoc(doc(db, 'commitments', commitment.id), data);
      },
      persistGroup: async (group: Group) => {
        const user = get().user;
        if (!user?.uid || !group.id) return;

        // Split group metadata from expenses for modularity
        const { expenses, ...groupData } = group as any;

        // Ensure no undefined values reach Firestore
        const data = {
          ...groupData,
          updatedAt: new Date().toISOString()
        };
        
        // Remove undefined keys
        Object.keys(data).forEach(key => data[key] === undefined && delete data[key]);

        // 1. Persist Group Metadata ONLY
        await setDoc(doc(db, 'groups', group.id), data, { merge: true });
      },
      deleteFromFirestore: async (collectionName: string, id: string) => {
        const user = get().user;
        if (!user?.uid) return;

        if (collectionName === 'incomes') {
          await get().persistIncome();
        } else if (collectionName === 'buckets') {
          await get().persistBucket();
        } else {
          const fsCollection = collectionName === 'cards' ? 'creditCards' :
            collectionName === 'expenses' ? 'shared_transactions' :
              collectionName;
          await deleteDoc(doc(db, fsCollection, id));
        }
      },
      purgeUserData: async (userId?: string) => {
        const uid = userId || get().user?.uid;
        if (!uid) return;

        const batch = writeBatch(db);

        try {
          // 1. Delete Credit Cards
          const cardsQuery = query(collection(db, 'creditCards'), where('userId', '==', uid));
          const cardsSnap = await getDocs(cardsQuery);
          cardsSnap.forEach((d) => batch.delete(d.ref));

          // 2. Delete Commitments
          const commitmentsQuery = query(collection(db, 'commitments'), where('userId', '==', uid));
          const commitmentsSnap = await getDocs(commitmentsQuery);
          commitmentsSnap.forEach((d) => batch.delete(d.ref));

          // 3. Update Groups (remove member)
          const groupsQuery = query(collection(db, 'groups'), where('members', 'array-contains', uid));
          const groupsSnap = await getDocs(groupsQuery);

          groupsSnap.forEach((d) => {
            const groupData = d.data();
            const newMembers = groupData.members.filter((mUid: string) => mUid !== uid);
            if (newMembers.length === 0) {
              batch.delete(d.ref);
            } else {
              batch.update(d.ref, { members: newMembers });
            }
          });

          // 4. Delete main user document
          batch.delete(doc(db, 'users', uid));

          // Commit all deletions
          await batch.commit();
        } catch (error) {
          console.error("❌ purgeUserData partial failure:", error);
          // We continue to logout even if the server-side cleanup had some issues
        } finally {
          // Nuclear option: clear persisted storage to prevent "cache raro"
          try {
            await AsyncStorage.removeItem('scope-app-storage');
          } catch (e) {
            console.error("Error clearing AsyncStorage:", e);
          }
          // Clear local state and trigger UI transition NO MATTER WHAT
          get().logout();
        }
      }
    }),
    {
      name: 'scope-storage',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

import { normalizeIncomeToMonthly } from '../utils/financeUtils';
export const getTotalIncome = (incomes: Income[]) =>
  incomes.reduce((sum, i) => sum + normalizeIncomeToMonthly(i.amount, i.frequency), 0);

