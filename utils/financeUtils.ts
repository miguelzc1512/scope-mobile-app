import { Commitment, Income, Bucket, CreditCard } from '../types';
import { isBefore, startOfMonth, parseISO, isValid } from 'date-fns';

/**
 * Checks if a commitment is active for a given month and year.
 */
export const isCommitmentActiveInMonth = (
    commitment: Commitment,
    targetMonth: number, // 0-11
    targetYear: number
): boolean => {
    if (commitment.active === false) return false;
    if (!commitment.startDate) return true; // Default to active if no start date

    const startDate = typeof commitment.startDate === 'string'
        ? parseISO(commitment.startDate)
        : commitment.startDate;

    if (!isValid(startDate)) return true;

    const targetDate = new Date(targetYear, targetMonth, 1);
    const startMonthDate = startOfMonth(startDate);

    // If the target month is BEFORE the start month, it's not active yet
    if (isBefore(targetDate, startMonthDate)) {
        return false;
    }

    // If there's a duration (totalMonths), check if it has expired
    if (commitment.type === 'debt' && commitment.totalMonths && commitment.totalMonths > 0) {
        const endMonthDate = new Date(startMonthDate);
        endMonthDate.setMonth(endMonthDate.getMonth() + commitment.totalMonths);

        // Target month must be BEFORE the end month
        if (!isBefore(targetDate, endMonthDate)) {
            return false;
        }
    }

    return true;
};

export interface FinancialTotals {
    totalIncome: number;
    fixedCosts: number; // debts + subscriptions + hub
    debtTotal: number;
    subTotal: number;
    hubTotal: number;
    operatingBalance: number; // Income - fixedCosts
    bucketsTotal: number;
    freeToSpend: number; // operatingBalance - bucketsTotal
    percentage: number; // Committed / Income
}

/**
 * Normalizes income to a monthly amount based on frequency.
 */
export const normalizeIncomeToMonthly = (amount: number, frequency: Income['frequency']): number => {
    switch (frequency) {
        case 'weekly':
            return (amount * 52) / 12;
        case 'biweekly':
            return (amount * 26) / 12;
        case 'semimonthly':
            return amount * 2;
        case 'yearly':
            return amount / 12;
        case 'monthly':
        default:
            return amount;
    }
};

/**
 * Calculates all financial totals for a given month/year.
 * Following the priority:
 * 1. Income - Fixed Costs = Operating Balance
 * 2. Operating Balance - Buckets = Free to Spend
 */
export const calculateFinancialTotals = (
    commitments: Commitment[],
    incomes: Income[],
    buckets: Bucket[],
    targetMonth: number = new Date().getMonth(),
    targetYear: number = new Date().getFullYear()
): FinancialTotals => {

    // 1. Calculate Total Normalized Income
    const totalIncome = incomes.reduce((acc, inc) => acc + normalizeIncomeToMonthly(inc.amount, inc.frequency), 0);


    // 2. Calculate Active Commitments for this month
    const activeCommitments = commitments.filter(c =>
        isCommitmentActiveInMonth(c, targetMonth, targetYear)
    );

    const activeDebtTotal = activeCommitments.reduce((acc, c) =>
        acc + (c.type === 'debt' && c.source !== 'hub' ? Number(c.monthlyAmount || 0) : 0), 0);

    const subTotal = activeCommitments.reduce((acc, c) =>
        acc + (c.type === 'subscription' ? Number(c.monthlyAmount || 0) : 0), 0);

    const hubTotal = activeCommitments.reduce((acc, c) =>
        acc + (c.source === 'hub' ? Number(c.monthlyAmount || 0) : 0), 0);

    // Calculate extra payments for this month
    const extraPaymentsTotal = activeCommitments.reduce((acc, c) => {
        if (!c.paymentHistory) return acc;
        const monthExtra = c.paymentHistory.reduce((pAcc, p) => {
            const pDate = typeof p.date === 'string' ? parseISO(p.date) : p.date;
            if (isValid(pDate) && pDate.getMonth() === targetMonth && pDate.getFullYear() === targetYear) {
                return pAcc + p.amount;
            }
            return pAcc;
        }, 0);
        return acc + monthExtra;
    }, 0);

    const debtTotal = activeDebtTotal + extraPaymentsTotal;

    const fixedCosts = debtTotal + subTotal + hubTotal;

    // Priority Logic Step 1
    const operatingBalance = totalIncome - fixedCosts;

    // 3. Calculate Buckets (always based on total income per user request in Dashboard, 
    // but let's ensure it follows the specified priority structure)
    const bucketsTotal = buckets.reduce((acc, b) => acc + (totalIncome * (b.percentage / 100)), 0);

    // Priority Logic Step 2
    const freeToSpend = operatingBalance - bucketsTotal;

    // Calculation for progress rings (percentage of total income committed)
    // Clamped to [0, 100] to prevent visual overflow in ring component
    const totalCommitted = fixedCosts + bucketsTotal;
    const percentage = totalIncome > 0 ? Math.min(100, (totalCommitted / totalIncome) * 100) : 0;

    return {
        totalIncome,
        fixedCosts,
        debtTotal,
        subTotal,
        hubTotal,
        operatingBalance,
        bucketsTotal,
        freeToSpend,
        percentage
    };
};

export interface DebtProjection {
    months: number;
    totalInterest: number;
    debtFreeDate: Date;
    totalPaid: number;
}

/**
 * Simulates debt payoff using a strict monthly budget and cascade effect.
 */
export function calculateDebtProjection(
    debts: Commitment[],
    cards: CreditCard[],
    extraMonthly: number = 0,
    withCascade: boolean = true
): DebtProjection {
    if (debts.length === 0) {
        return { months: 0, totalInterest: 0, debtFreeDate: new Date(), totalPaid: 0 };
    }

    let totalInterest = 0;
    let months = 0;
    const now = new Date();

    let simDebts = debts.map(d => {
        const card = cards.find(c => c.id === d.cardId);
        const startDate = typeof d.startDate === 'string' ? parseISO(d.startDate) : d.startDate;
        return {
            balance: d.totalAmount || 0,
            annualRate: card?.interestRate || d.interestRate || 0,
            minPayment: d.monthlyAmount || 0,
            startDate: isValid(startDate) ? startDate : new Date()
        };
    });

    // Strategy: Apply one-time extra payment at the start
    if (extraMonthly > 0 && simDebts.length > 0) {
        simDebts[0].balance = Math.max(0, simDebts[0].balance - extraMonthly);
    }

    // Every month we have a fixed capacity to pay
    const monthlyBudget = simDebts.reduce((acc, d) => acc + d.minPayment, 0);

    while (simDebts.some(d => d.balance > 0) && months < 600) {
        months++;
        let availableCash = monthlyBudget;

        // 1. Accrue Interest for Active Debts
        simDebts.forEach(d => {
            if (d.balance > 0) {
                const targetDate = new Date(now.getFullYear(), now.getMonth() + months - 1, 1);
                const startMonthDate = startOfMonth(d.startDate);

                if (!isBefore(targetDate, startMonthDate)) {
                    const monthlyRate = (d.annualRate || 0) / 100 / 12;
                    // Round interest to cents to prevent floating-point drift over long simulations
                    const interest = Math.round(d.balance * monthlyRate * 100) / 100;
                    totalInterest += interest;
                    d.balance = Math.round((d.balance + interest) * 100) / 100;
                }
            }
        });

        if (withCascade) {
            // Cascade Logic: Apply budget to debts in priority order
            for (let d of simDebts) {
                if (d.balance > 0) {
                    const targetDate = new Date(now.getFullYear(), now.getMonth() + months - 1, 1);
                    const startMonthDate = startOfMonth(d.startDate);

                    if (!isBefore(targetDate, startMonthDate)) {
                        const payment = Math.min(d.balance, availableCash);
                        d.balance -= payment;
                        availableCash -= payment;
                    }
                }
            }
        } else {
            // Linear Logic: Each debt gets its min payment, capped at remaining balance
            simDebts.forEach(d => {
                const targetDate = new Date(now.getFullYear(), now.getMonth() + months - 1, 1);
                const startMonthDate = startOfMonth(d.startDate);

                if (d.balance > 0 && !isBefore(targetDate, startMonthDate)) {
                    const payment = Math.min(d.balance, Math.max(0, d.minPayment));
                    d.balance = Math.round((d.balance - payment) * 100) / 100;
                }
            });
        }
    }

    const totalPrincipal = debts.reduce((acc, d) => acc + (d.totalAmount || 0), 0);
    const date = new Date(now.getFullYear(), now.getMonth() + months, 1);

    return {
        months,
        totalInterest,
        totalPaid: totalPrincipal + totalInterest,
        debtFreeDate: date
    };
}

/**
 * Calculates the date when the very last installment of all commitments ends,
 * as per the "totalMonths" defined in each commitment.
 */
export function getLatestCommitmentEndDate(commitments: Commitment[]): Date | null {
    if (commitments.length === 0) return null;

    let latestDate: Date | null = null;

    commitments.forEach(c => {
        // We only care about debts and fixed costs that are NOT subscriptions
        if (c.type === 'subscription') return;
        if (!c.totalMonths || c.totalMonths <= 0) return;

        const startDate = typeof c.startDate === 'string' ? parseISO(c.startDate) : c.startDate;
        if (!isValid(startDate)) return;

        const endDate = new Date(startDate);
        // Match simulation: if 1 month duration starts in Jan, freedom starts in Feb
        endDate.setMonth(endDate.getMonth() + c.totalMonths);

        if (!latestDate || endDate > latestDate) {
            latestDate = endDate;
        }
    });

    return latestDate;
}
