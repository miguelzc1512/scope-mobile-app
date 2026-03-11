import { Commitment } from '../types';

/**
 * Calculates the total occupied balance on a credit card based on its active debts.
 * The occupied balance drops as payments are made over time.
 *
 * HARDENED: All numeric fields are coerced with Number() and guarded with || 0
 * to prevent NaN propagation from undefined/null Firestore fields.
 * Result is clamped to >= 0 to prevent negative balances from drift.
 */
export const calculateCardUsed = (cardCommitments: Commitment[]): number => {
    return cardCommitments.reduce((acc, c) => {
        if (c.type === 'debt' && c.active !== false) {
            const now = new Date();
            const start = typeof c.startDate === 'string' ? new Date(c.startDate) : (c.startDate || new Date());
            const parsedStart = isNaN(start.getTime()) ? new Date() : start;

            const monthlyAmount = Number(c.monthlyAmount) || 0;
            const totalAmount = Number(c.totalAmount) || 0;
            const totalMonths = Number(c.totalMonths) || 0;

            let remaining = 0;
            if (totalMonths > 0) {
                const diffMonths = (now.getFullYear() - parsedStart.getFullYear()) * 12
                    + (now.getMonth() - parsedStart.getMonth());
                const paymentsMade = Math.min(Math.max(diffMonths, 0), totalMonths);
                const remainingMonths = totalMonths - paymentsMade;
                remaining = remainingMonths * monthlyAmount;
            } else {
                remaining = totalAmount || monthlyAmount;
            }

            return acc + Math.max(0, remaining);
        }
        return acc;
    }, 0);
};
