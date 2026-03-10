import { Commitment } from '../types';

/**
 * Calculates the total occupied balance on a credit card based on its active debts.
 * The occupied balance drops as payments are made over time.
 */
export const calculateCardUsed = (cardCommitments: Commitment[]): number => {
    return cardCommitments.reduce((acc, c) => {
        if (c.type === 'debt' && c.active !== false) {
            const now = new Date();
            const start = typeof c.startDate === 'string' ? new Date(c.startDate) : (c.startDate || new Date());
            const parsedStart = isNaN(start.getTime()) ? new Date() : start;

            let remaining = 0;
            if (c.totalMonths) {
                const diffMonths = (now.getFullYear() - parsedStart.getFullYear()) * 12 + (now.getMonth() - parsedStart.getMonth());
                const paymentsMade = Math.min(Math.max(diffMonths >= 0 ? diffMonths + 1 : 0, 0), c.totalMonths);
                const remainingMonths = c.totalMonths - paymentsMade;
                remaining = remainingMonths * c.monthlyAmount;
            } else {
                remaining = c.totalAmount || c.monthlyAmount;
            }
            return acc + remaining;
        }
        return acc;
    }, 0);
};
