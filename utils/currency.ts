import { useAppStore } from '../store/appStore';

export const formatCurrency = (amount: number) => {
    const isGhostMode = useAppStore.getState().isGhostMode;
    if (isGhostMode) return '*****';

    return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
};
