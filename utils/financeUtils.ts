import { Commitment, Income, Bucket } from '../types';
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

    // 1. Calculate Total Income
    const totalIncome = incomes.reduce((acc, inc) => acc + inc.amount, 0);

    // 2. Calculate Active Commitments for this month
    const activeCommitments = commitments.filter(c =>
        isCommitmentActiveInMonth(c, targetMonth, targetYear)
    );

    const debtTotal = activeCommitments.reduce((acc, c) =>
        acc + (c.type === 'debt' && c.source !== 'hub' ? Number(c.monthlyAmount || 0) : 0), 0);

    const subTotal = activeCommitments.reduce((acc, c) =>
        acc + (c.type === 'subscription' ? Number(c.monthlyAmount || 0) : 0), 0);

    const hubTotal = activeCommitments.reduce((acc, c) =>
        acc + (c.source === 'hub' ? Number(c.monthlyAmount || 0) : 0), 0);

    const fixedCosts = debtTotal + subTotal + hubTotal;

    // Priority Logic Step 1
    const operatingBalance = totalIncome - fixedCosts;

    // 3. Calculate Buckets (always based on total income per user request in Dashboard, 
    // but let's ensure it follows the specified priority structure)
    const bucketsTotal = buckets.reduce((acc, b) => acc + (totalIncome * (b.percentage / 100)), 0);

    // Priority Logic Step 2
    const freeToSpend = operatingBalance - bucketsTotal;

    // Calculation for progress rings (percentage of total income committed)
    const totalCommitted = fixedCosts + bucketsTotal;
    const percentage = totalIncome > 0 ? (totalCommitted / totalIncome) * 100 : 0;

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
