import {
    isSameDay,
    startOfMonth,
    endOfMonth,
    eachDayOfInterval,
    eachMonthOfInterval,
    addMonths,
    isAfter,
    isBefore,
    differenceInMonths,
    differenceInDays,
    format,
    getDate,
    parseISO
} from 'date-fns';
import { Commitment } from '../types';

/**
 * Checks if a commitment has a payment on a specific date.
 */
export const isCommitmentOnDate = (date: Date, commitment: Commitment): boolean => {
    if (!commitment.active) return false;

    const start = new Date(commitment.startDate);
    const targetDay = getDate(start);
    const currentDay = getDate(date);

    // 1. Must be after or on start date
    if (isBefore(date, startOfMonth(start))) return false;

    // 2. If it's a debt, must be within the totalMonths range
    if (commitment.type === 'debt' && commitment.totalMonths) {
        const diff = differenceInMonths(startOfMonth(date), startOfMonth(start));
        if (diff < 0 || diff >= commitment.totalMonths) return false;
    }

    // 3. Check if it's the right day of the month
    const lastDayOfMonth = getDate(endOfMonth(date));
    const effectiveDay = Math.min(targetDay, lastDayOfMonth);

    return currentDay === effectiveDay;
};

/**
 * Returns all commitments that have a payment on a specific date.
 */
export const getCommitmentsForDate = (date: Date, commitments: Commitment[]): Commitment[] => {
    return commitments.filter(c => isCommitmentOnDate(date, c));
};

/**
 * Calculates the total daily expense for every day in a month.
 * Returns a map of "YYYY-MM-DD" -> totalAmount.
 */
export const getMonthHeatmapData = (year: number, month: number, commitments: Commitment[]): Record<string, number> => {
    const start = new Date(year, month, 1);
    const end = endOfMonth(start);
    const days = eachDayOfInterval({ start, end });

    const heatmap: Record<string, number> = {};

    days.forEach(day => {
        const dayStr = format(day, 'yyyy-MM-dd');
        const dayCommitments = getCommitmentsForDate(day, commitments);
        const total = dayCommitments.reduce((acc, c) => acc + c.monthlyAmount, 0);
        if (total > 0) {
            heatmap[dayStr] = total;
        }
    });

    return heatmap;
};

/**
 * Maps proximity to the next expense to a color (Green -> Red).
 * @param daysToNext Distance in days.
 * @param threshold Maximum distance for the gradient (e.g., 7 days).
 */
export const getProximityColor = (daysToNext: number, threshold: number = 7): string => {
    if (daysToNext > threshold) return 'rgba(34, 197, 94, 0.15)'; // Solid Green (Safe)

    // Calculate intensity (0.0 far -> 1.0 close)
    const factor = Math.max(0, 1 - (daysToNext / threshold));

    // Interpolate between Green (15%) and Red (35%)
    // Simplified: We'll use levels to keep it consistent with the UI
    if (factor < 0.3) return 'rgba(34, 197, 94, 0.15)';   // Green
    if (factor < 0.6) return 'rgba(234, 179, 8, 0.15)';   // Yellow/Amber (Approaching)
    return 'rgba(244, 63, 94, 0.15)';                     // Reddish/Rose (Imminent)
};

/**
 * Maps a total amount to a heatmap intensity color (RED for expenses).
 */
export const getHeatmapColor = (amount: number): string => {
    if (amount <= 0) return 'transparent';
    if (amount < 200) return 'rgba(244, 63, 94, 0.25)'; // Rose-500 @ 25%
    if (amount < 1000) return 'rgba(244, 63, 94, 0.5)'; // Rose-500 @ 50%
    if (amount < 5000) return 'rgba(244, 63, 94, 0.75)'; // Rose-500 @ 75%
    return 'rgba(244, 63, 94, 0.95)'; // Rose-500 @ 95%
};
/**
 * Finds the next date with at least one commitment, starting from a given date.
 * Searches up to maxDays ahead.
 */
export const getNextExpenseDate = (startDate: Date, commitments: Commitment[], maxDays: number = 31): Date | null => {
    for (let i = 1; i <= maxDays; i++) {
        const targetDate = new Date(startDate);
        targetDate.setDate(startDate.getDate() + i);
        if (getCommitmentsForDate(targetDate, commitments).length > 0) {
            return targetDate;
        }
    }
    return null;
};
