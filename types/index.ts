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

export interface Group {
    id: string;
    name: string;
    amount: number;
    avatar: string;
    type: string;
}
