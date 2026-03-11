export interface CreditCard {
    id: string;
    userId: string;
    alias: string;
    color: string;
    icon: string;
    last4Digits: string;
    cutoffDay?: number;
    paymentDueDay?: number;
    expiryDate?: string;
    creditLimit?: number;
    used?: number;
    interestRate?: number;
}

export interface ExtraPayment {
    id: string;
    amount: number;
    date: Date | string;
}

export interface Commitment {
    id?: string;
    userId?: string;
    name: string;
    type: 'debt' | 'subscription';
    totalAmount?: number;
    monthlyAmount: number;
    interestRate?: number;
    totalMonths?: number;
    startDate: Date | string;
    nextPaymentDate?: Date | string;
    active?: boolean;
    cardId?: string;
    isShared?: boolean;
    source?: string; // 'hub' for shared commits
    paymentHistory?: ExtraPayment[];
    totalAmountPaid?: number;
    groupId?: string;
    groupName?: string;
    parentExpenseId?: string;
}

export interface Income {
    id: string;
    name: string;
    amount: number;
    frequency: 'monthly' | 'semimonthly' | 'weekly' | 'biweekly' | 'yearly';
    paymentDay?: number;
    paymentDay2?: number;
    nextPaymentDate?: Date | string;
}

export interface UserProfile {
    uid: string;
    displayName?: string;
    email?: string;
    plan?: 'free' | 'pro' | 'ultimate';
    monthlyIncome?: number;
    incomes?: Income[];
    photoURL?: string;
}

export interface Bucket {
    id: string;
    name: string;
    percentage: number;
    color: string;
}

export interface GroupExpense {
    id: string;
    groupId: string;
    name: string;
    duration: string;
    paidBy: string;
    paidById?: string; // UID of the payer
    totalPaid: number;
    type: 'owe' | 'receive' | 'paid' | 'settlement';
    userAmount: number;
    date: string;
    splits?: Record<string, number>;
    createdAt?: any;
}

export interface GroupMember {
    id: string; // UID
    name: string;
    email?: string;
    initials: string;
    role: 'owner' | 'admin' | 'member';
    status?: string;
}

export interface Group {
    id: string;
    name: string;
    amount: number; // Current balance or total?
    avatar: string;
    type: string;
    members: string[]; // Array of UIDs
    membersDetail?: GroupMember[];
    expenses?: GroupExpense[]; // Loaded locally from shared_transactions
    balances?: Record<string, number>; // Map of UID -> Pre-computed net balance
    createdAt: any;
    createdBy: string; // UID
    simplifyDebts?: boolean; // Global setting: show simplified debt view for all members
}
