export type PlanType = 'Gratis' | 'Pro' | 'Elite';

export interface PlanLimits {
    maxDeudas: number;
    maxSuscripciones: number;
    maxIngresos: number;
    maxTarjetas: number;
    maxBuckets: number;
    timelineMonths: number;
    calendarMonths: number;
    hasAvalanche: boolean;
    hasSimulator: boolean;
    maxGroups: number;
}

export const PLAN_LIMITS: Record<PlanType, PlanLimits> = {
    'Gratis': {
        maxDeudas: 5,
        maxSuscripciones: 3,
        maxIngresos: 1,
        maxTarjetas: 1,
        maxBuckets: 1,
        timelineMonths: 6,
        calendarMonths: 3,
        hasAvalanche: false,
        hasSimulator: false,
        maxGroups: 1,
    },
    'Pro': {
        maxDeudas: 15,
        maxSuscripciones: 5,
        maxIngresos: 3,
        maxTarjetas: 3,
        maxBuckets: 5,
        timelineMonths: 12,
        calendarMonths: 12,
        hasAvalanche: true,
        hasSimulator: true,
        maxGroups: 3,
    },
    'Elite': {
        maxDeudas: 100, // Ilimitado en el PDF, usamos 100 como límite práctico o alto
        maxSuscripciones: 100,
        maxIngresos: 100,
        maxTarjetas: 100,
        maxBuckets: 100,
        timelineMonths: 24,
        calendarMonths: 24,
        hasAvalanche: true,
        hasSimulator: true,
        maxGroups: 100,
    }
};
