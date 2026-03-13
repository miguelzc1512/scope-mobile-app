import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, Platform, TouchableOpacity, TextInput, KeyboardAvoidingView, StyleSheet, Alert, LayoutAnimation, UIManager } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, CardContent } from '../../components/ui/Card';
import { Plus, Eye, EyeOff, TrendingUp, TrendingDown, ChevronRight, ChevronUp, ChevronDown, Calculator, Trophy, Flame, Info, DollarSign, Target, CreditCard as CardIcon, Lock as LockIcon, Calendar, Zap, Trash2 } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { formatCurrency } from '../../utils/currency';
import { format, addMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAppStore, getTotalIncome } from '../../store/appStore';
import { useTheme } from '../../context/ThemeContext';
import { LiquidGlass } from '../../components/ui/LiquidGlass';
import * as Haptics from 'expo-haptics';
import { cn } from '../../utils/cn';
import { Commitment, Bucket } from '../../types';
import { AddBucketModal } from '../../components/commitments/AddBucketModal';
import { Swipeable } from 'react-native-gesture-handler';
import { calculateFinancialTotals, isCommitmentActiveInMonth, calculateDebtProjection, getLatestCommitmentEndDate } from '../../utils/financeUtils';
import { PLAN_LIMITS } from '../../utils/planLimits';
import { PremiumFeatureModal } from '../../components/ui/PremiumFeatureModal';
import { NotificationService } from '../../services/notifications/NotificationService';

export default function PlannerScreen() {
    const { isGhostMode, toggleGhostMode, commitments, buckets, incomes, updateBucket, setBuckets, cards, currentPlan, applyExtraPayment } = useAppStore();
    const { colors, isDark } = useTheme();

    if (Platform.OS === 'android') {
        if (UIManager.setLayoutAnimationEnabledExperimental) {
            UIManager.setLayoutAnimationEnabledExperimental(true);
        }
    }

    const now = new Date();
    const totals = useMemo(() =>
        calculateFinancialTotals(commitments, incomes, buckets, now.getMonth(), now.getFullYear()),
        [commitments, incomes, buckets]
    );

    const { totalIncome, fixedCosts, operatingBalance, freeToSpend } = totals;
    // const totalIncome = useMemo(() => getTotalIncome(incomes), [incomes]); // Removed
    const insets = useSafeAreaInsets();
    const [activeTab, setActiveTab] = useState<'strategy' | 'buckets'>('strategy');
    const [strategy, setStrategy] = useState<'snowball' | 'avalanche'>('snowball');
    const [showAddBucket, setShowAddBucket] = useState(false);
    const [editingBucket, setEditingBucket] = useState<Bucket | null>(null);
    const [showPremiumModal, setShowPremiumModal] = useState(false);
    const [premiumFeature, setPremiumFeature] = useState<{ name: string, limit: number }>({ name: '', limit: 0 });

    // Simulator State
    const [selectedDebtId, setSelectedDebtId] = useState<string | null>(null);
    const [extraPayment, setExtraPayment] = useState<string>('');
    const [projectionMonths, setProjectionMonths] = useState(6);

    const handleApplyExtraPayment = () => {
        const amount = parseFloat(extraPayment);
        if (isNaN(amount) || amount <= 0 || sortedDebts.length === 0) return;

        const targetDebt = sortedDebts[0];

        Alert.alert(
            "Aplicar Pago Extra",
            `¿Deseas aplicar un pago extra de ${formatCurrency(amount)} a tu deuda "${targetDebt.name}"?`,
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Aplicar",
                    onPress: () => {
                        applyExtraPayment(amount, strategy);
                        setExtraPayment('');
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    }
                }
            ]
        );
    };

    const debts = commitments.filter(c => c.type === 'debt' && c.active !== false);

    // Sorting Logic
    const sortedDebts = [...debts].sort((a, b) => {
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

    const latestCommitmentDate = useMemo(() => getLatestCommitmentEndDate(commitments), [commitments]);

    useEffect(() => {
        if (!selectedDebtId && sortedDebts.length > 0) {
            setSelectedDebtId(sortedDebts[0].id || null);
        }
    }, [sortedDebts]);

    const selectedDebt = sortedDebts.find(d => d.id === selectedDebtId);

    // Payoff Math
    const calculatePayoff = (debt: Commitment, extra: number) => {
        if (!debt || debt.monthlyAmount <= 0) return { months: 0, totalPaid: 0, totalInterest: 0, annualRate: 0 };
        const balance = debt.totalAmount || 0;

        // Find linked card for APR
        const card = cards.find(c => c.id === debt.cardId);
        const annualRate = card?.interestRate || debt.interestRate || 0;

        if (annualRate <= 0) {
            const months = Math.ceil(Math.max(0, balance - extra) / debt.monthlyAmount);
            return { months, totalPaid: balance, totalInterest: 0, annualRate };
        }

        const monthlyRate = annualRate / 100 / 12;
        const monthlyPayment = debt.monthlyAmount;

        let remainingBalance = balance - extra;
        let months = 0;
        let totalInterest = 0;

        // Simple amortization loop for projection
        while (remainingBalance > 0 && months < 600) { // Cap at 50 years to avoid infinite loops
            const interest = Math.max(0, remainingBalance * monthlyRate);
            totalInterest += interest;
            remainingBalance = remainingBalance + interest - monthlyPayment;
            months++;
        }

        return {
            months,
            totalPaid: balance + totalInterest,
            totalInterest,
            annualRate
        };
    };

    const globalStrategy = useMemo(() => {
        if (sortedDebts.length === 0) return null;

        const extraMonthly = parseFloat(extraPayment) || 0;
        const current = calculateDebtProjection(sortedDebts, cards, extraMonthly, true);
        const baseline = calculateDebtProjection(sortedDebts, cards, 0, false);

        return {
            ...current,
            interestSaved: Math.max(0, baseline.totalInterest - current.totalInterest),
            totalPaid: current.totalPaid
        };
    }, [sortedDebts, extraPayment, cards]);

    const currentStats = selectedDebt ? calculatePayoff(selectedDebt, 0) : { months: 0, totalPaid: 0, totalInterest: 0, annualRate: 0 };
    const extraNum = parseFloat(extraPayment) || 0;
    const acceleratedStats = selectedDebt ? calculatePayoff(selectedDebt, extraNum) : { months: 0, totalPaid: 0, totalInterest: 0, annualRate: 0 };
    const monthsSaved = Math.max(0, currentStats.months - acceleratedStats.months);

    // Buckets Math - Already calculated in 'totals' following the new unified logic
    // const fixedCosts = commitments.reduce((acc, c) => c.active ? acc + c.monthlyAmount : acc, 0);
    // const freeToSpend = Math.max(0, totalIncome - fixedCosts);
    const totalAllocatedPercent = buckets.reduce((acc, b) => acc + b.percentage, 0);

    const handleAddBucket = (newBucket: { id?: string; name: string; percentage: number; color: string }) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        
        // Notificación si llega al 80%
        if (newBucket.percentage >= 80) {
            NotificationService.sendBucketAlert(newBucket.name, newBucket.percentage);
        }

        if (newBucket.id) {
            // Update existing
            const updatedBuckets = buckets.map(b => b.id === newBucket.id ? { ...b, ...newBucket } : b);
            setBuckets(updatedBuckets as Bucket[]);
        } else {
            // Check limit
            const limit = PLAN_LIMITS[currentPlan].maxBuckets;
            if (buckets.length >= limit) {
                setPremiumFeature({ name: 'Savings Buckets', limit });
                setShowPremiumModal(true);
                return;
            }
            // Create new
            const bucketWithId: Bucket = {
                ...newBucket,
                id: `b${Date.now()}`
            } as Bucket;
            setBuckets([...buckets, bucketWithId]);
        }
        setEditingBucket(null);
    };

    const handleDeleteBucket = (id: string) => {
        // Mejorar la animación de borrado para que se sienta más fluida
        LayoutAnimation.configureNext({
            duration: 350,
            delete: {
                type: LayoutAnimation.Types.easeInEaseOut,
                property: LayoutAnimation.Properties.opacity,
            },
            update: {
                type: LayoutAnimation.Types.spring,
                springDamping: 0.7,
            },
        });
        const updatedBuckets = buckets.filter(b => b.id !== id);
        setBuckets(updatedBuckets);
        setEditingBucket(null);
    };

    const handleStrategyChange = (newStrategy: 'snowball' | 'avalanche') => {
        if (newStrategy === 'avalanche' && !PLAN_LIMITS[currentPlan].hasAvalanche) {
            setPremiumFeature({ name: 'Estrategia Avalancha', limit: 0 });
            setShowPremiumModal(true);
        } else {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setStrategy(newStrategy);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className="flex-1 bg-background"
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
            <View style={{ backgroundColor: colors.background }} className="flex-1">
                {/* Header */}
                <View
                    style={{ paddingTop: Platform.OS === 'android' ? 32 : insets.top }}
                    className="absolute top-0 left-0 right-0 z-10 flex-row items-center justify-between px-4 pb-4"
                >
                    <LiquidGlass
                        intensity={100}
                        tint={isDark ? "systemThinMaterialDark" : "light"}
                        borderRadius={32}
                        className="flex-row items-center px-8 h-[64px]"
                    >
                        <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-2xl font-extrabold tracking-tight">Planner</Text>
                    </LiquidGlass>

                    <LiquidGlass
                        intensity={100}
                        tint={isDark ? "systemThinMaterialDark" : "light"}
                        borderRadius={32}
                        className="flex-row items-center gap-6 rounded-full px-6 h-[64px]"
                    >
                        <TouchableOpacity className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center" onPress={() => toggleGhostMode()}>
                            {isGhostMode ? <EyeOff color={colors.textPrimary} size={20} /> : <Eye color={colors.textPrimary} size={20} />}
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => {
                                const limit = PLAN_LIMITS[currentPlan].maxBuckets;
                                if (buckets.length >= limit) {
                                    setPremiumFeature({ name: 'Savings Buckets', limit });
                                    setShowPremiumModal(true);
                                } else {
                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                    setShowAddBucket(true);
                                }
                            }}
                            className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                        >
                            {buckets.length >= PLAN_LIMITS[currentPlan].maxBuckets ? (
                                <LockIcon color={colors.textPrimary} size={18} />
                            ) : (
                                <Plus color={colors.textPrimary} size={20} />
                            )}
                        </TouchableOpacity>
                    </LiquidGlass>
                </View>

                <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false} keyboardDismissMode="on-drag" contentContainerStyle={{ paddingTop: insets.top + 100, paddingBottom: 120 }}>
                    {/* Tabs */}
                    <View style={{ backgroundColor: isDark ? '#09090B' : '#F4F4F5', borderColor: isDark ? '#18181B' : '#E4E4E7' }} className="flex-row mb-6 gap-2 p-1.5 rounded-[24px] border">
                        <TouchableOpacity
                            onPress={() => { Haptics.selectionAsync(); setActiveTab('strategy'); }}
                            style={{
                                backgroundColor: activeTab === 'strategy'
                                    ? (isDark ? '#FFFFFF' : '#000000')
                                    : 'transparent'
                            }}
                            className="flex-1 py-3 items-center rounded-2xl"
                        >
                            <Text
                                style={{
                                    color: activeTab === 'strategy'
                                        ? (isDark ? '#000000' : '#FFFFFF')
                                        : (isDark ? '#52525B' : '#71717A')
                                }}
                                className="font-bold text-xs uppercase tracking-widest"
                            >
                                Estrategia
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => { Haptics.selectionAsync(); setActiveTab('buckets'); }}
                            style={{
                                backgroundColor: activeTab === 'buckets'
                                    ? (isDark ? '#FFFFFF' : '#000000')
                                    : 'transparent'
                            }}
                            className="flex-1 py-3 items-center rounded-2xl"
                        >
                            <Text
                                style={{
                                    color: activeTab === 'buckets'
                                        ? (isDark ? '#000000' : '#FFFFFF')
                                        : (isDark ? '#52525B' : '#71717A')
                                }}
                                className="font-bold text-xs uppercase tracking-widest"
                            >
                                Buckets
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {activeTab === 'strategy' ? (
                        <View>
                            {/* Strategy Toggles */}
                            <View className="flex-row gap-2 mb-8">
                                <TouchableOpacity
                                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setStrategy('snowball'); }}
                                    style={{
                                        backgroundColor: strategy === 'snowball' ? (isDark ? '#FFFFFF' : '#000000') : (isDark ? '#09090B' : 'transparent'),
                                        borderColor: strategy === 'snowball' ? (isDark ? '#FFFFFF' : '#000000') : (isDark ? '#18181B' : '#E4E4E7')
                                    }}
                                    className="flex-1 py-4 rounded-3xl border items-center justify-center gap-2"
                                >
                                    <Trophy
                                        size={18}
                                        color={strategy === 'snowball' ? (isDark ? '#000000' : '#FFFFFF') : (isDark ? '#52525B' : '#71717A')}
                                    />
                                    <Text
                                        style={{
                                            color: strategy === 'snowball' ? (isDark ? '#000000' : '#FFFFFF') : (isDark ? '#52525B' : '#71717A')
                                        }}
                                        className="font-black text-[10px] uppercase tracking-widest"
                                    >
                                        Snowball
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => handleStrategyChange('avalanche')}
                                    style={{
                                        backgroundColor: strategy === 'avalanche' ? (isDark ? '#FFFFFF' : '#000000') : (isDark ? '#09090B' : 'transparent'),
                                        borderColor: strategy === 'avalanche' ? (isDark ? '#FFFFFF' : '#000000') : (isDark ? '#18181B' : '#E4E4E7'),
                                        opacity: (!PLAN_LIMITS[currentPlan].hasAvalanche) ? 0.5 : 1
                                    }}
                                    className="flex-1 py-4 rounded-3xl border items-center justify-center gap-2"
                                >
                                    <View className="flex-row items-center gap-1">
                                        <Flame
                                            size={18}
                                            color={strategy === 'avalanche'
                                                ? (isDark ? '#000000' : '#FFFFFF')
                                                : (isDark ? '#52525B' : '#71717A')}
                                        />
                                        {!PLAN_LIMITS[currentPlan].hasAvalanche && (
                                            <LockIcon size={12} color={strategy === 'avalanche' ? (isDark ? '#000000' : '#FFFFFF') : (isDark ? '#52525B' : '#71717A')} />
                                        )}
                                    </View>
                                    <Text
                                        style={{
                                            color: strategy === 'avalanche' ? (isDark ? '#000000' : '#FFFFFF') : (isDark ? '#52525B' : '#71717A')
                                        }}
                                        className="font-black text-[10px] uppercase tracking-widest"
                                    >
                                        Avalanche
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {/* Global Summary Card */}
                            {globalStrategy && sortedDebts.length > 0 && (
                                <View style={{ backgroundColor: isDark ? '#18181B' : '#FFFFFF', borderColor: isDark ? '#27272A' : '#E4E4E7' }} className="p-6 rounded-[40px] border mb-8 shadow-sm">
                                    <View className="flex-row items-center gap-4 mb-5">
                                        <View className="bg-blue-500/10 p-3 rounded-2xl">
                                            <Trophy color="#3b82f6" size={32} />
                                        </View>
                                        <View className="flex-1">
                                            <Text style={{ color: isDark ? '#A1A1AA' : '#71717A' }} className="text-[10px] font-black uppercase tracking-[2px]">Meta: Cero Deudas</Text>
                                            <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-3xl font-black">
                                                {(() => {
                                                    const date = Math.max(globalStrategy.debtFreeDate.getTime(), (latestCommitmentDate?.getTime() || 0));
                                                    const formatted = format(date, 'MMMM yyyy', { locale: es });
                                                    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
                                                })()}
                                            </Text>
                                        </View>
                                    </View>

                                    <View className="flex-row gap-6">
                                        <View className="flex-1">
                                            <Text style={{ color: isDark ? '#A1A1AA' : '#71717A' }} className="text-[10px] font-bold uppercase mb-1">Tiempo</Text>
                                            <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-xl font-black">
                                                {Math.max(globalStrategy.months, latestCommitmentDate ? (latestCommitmentDate.getFullYear() * 12 + latestCommitmentDate.getMonth()) - (now.getFullYear() * 12 + now.getMonth()) : 0)} meses
                                            </Text>
                                        </View>
                                        <View className="flex-1">
                                            <Text style={{ color: isDark ? '#A1A1AA' : '#71717A' }} className="text-[10px] font-bold uppercase mb-1">Ahorro Interés</Text>
                                            <Text className="text-emerald-500 text-xl font-black">{formatCurrency(globalStrategy.interestSaved)}</Text>
                                        </View>
                                    </View>


                                    {freeToSpend < 0 && (
                                        <View className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex-row items-center gap-3">
                                            <Info size={18} color="#f43f5e" />
                                            <Text className="text-rose-500 text-[11px] font-bold flex-1">
                                                Tus gastos y buckets superan tus ingresos. Ajusta tu presupuesto para asegurar que esta estrategia sea sostenible.
                                            </Text>
                                        </View>
                                    )}


                                </View>
                            )}

                            {/* Debt List */}
                            <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-[10px] font-black uppercase tracking-widest mb-4 ml-2">Orden de Pago Recomendado</Text>

                            <View className="mb-6 p-4 rounded-3xl bg-amber-500/10 border border-amber-500/20 flex-row items-center gap-3 mx-1">
                                <Info size={16} color="#f59e0b" />
                                <Text className="text-orange-500 text-[10px] font-bold flex-1">
                                    Este sería el pago que harías en caso de pagar el mínimo de la tarjeta de crédito.
                                </Text>
                            </View>

                            {sortedDebts.map((debt, i) => {
                                const payoff = calculatePayoff(debt, 0);
                                const extraNum = parseFloat(extraPayment) || 0;
                                // For the first debt, we show accelerated payoff
                                const payoffWithExtra = i === 0 ? calculatePayoff(debt, extraNum) : payoff;

                                const card = cards.find(c => c.id === debt.cardId);
                                const annualRate = card?.interestRate || debt.interestRate || 0;

                                const isSelected = selectedDebt?.id === debt.id;
                                return (
                                    <TouchableOpacity
                                        key={debt.id}
                                        onPress={() => { Haptics.selectionAsync(); setSelectedDebtId(debt.id || null); }}
                                        activeOpacity={0.9}
                                    >
                                        <Card
                                            style={{
                                                backgroundColor: isSelected ? (isDark ? '#FFFFFF' : '#000000') : (isDark ? '#18181B' : '#F4F4F5'),
                                            }}
                                            className="mb-3 overflow-hidden rounded-[32px] border-0"
                                        >
                                            <CardContent className="p-5 flex-row items-center">
                                                {/* Left: Circular Index */}
                                                <View style={{ backgroundColor: isDark ? '#27272A' : '#FFFFFF' }} className="w-12 h-12 rounded-full items-center justify-center mr-4 border border-border">
                                                    <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="font-black text-lg">{i + 1}</Text>
                                                </View>

                                                {/* Center: Details */}
                                                <View className="flex-1">
                                                    <View className="flex-row items-center mb-1">
                                                        <Text style={{ color: isSelected ? (isDark ? '#000000' : '#FFFFFF') : (isDark ? '#FFFFFF' : '#000000') }} className="font-black text-base">{debt.name.toLowerCase()}</Text>
                                                    </View>

                                                    <Text style={{ color: isSelected ? (isDark ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.6)') : (isDark ? '#A1A1AA' : '#71717A') }} className="text-xs font-medium">
                                                        Saldo: {formatCurrency(debt.totalAmount || 0)} • Tasa: {annualRate}%
                                                    </Text>

                                                    <View className="flex-row items-center mt-1">
                                                        <Text className="text-orange-500 text-[10px] font-bold">
                                                            Liquida en: {payoffWithExtra.months} meses
                                                        </Text>
                                                        {i === 0 && extraNum > 0 && (
                                                            <Text className="text-emerald-500 text-[10px] font-black ml-1 uppercase">
                                                                (Acelerado ✔)
                                                            </Text>
                                                        )}
                                                        {payoff.totalInterest > 0 && (
                                                            <Text className="text-orange-500/60 text-[10px] ml-1 font-bold">
                                                                (+{formatCurrency(payoff.totalInterest)} interés)
                                                            </Text>
                                                        )}
                                                    </View>
                                                </View>

                                                {/* Right: Payment Amount */}
                                                <View className="items-end ml-2">
                                                    {i === 0 && (
                                                        <View className="mb-1 px-2 py-0.5 rounded-full bg-emerald-500/20">
                                                            <Text className="text-emerald-500 text-[8px] font-black uppercase tracking-tighter">RECOMENDADO</Text>
                                                        </View>
                                                    )}
                                                    <Text style={{ color: isSelected ? (isDark ? '#000000' : '#FFFFFF') : (isDark ? '#FFFFFF' : '#000000') }} className="font-black text-lg">
                                                        {formatCurrency(debt.monthlyAmount)}
                                                    </Text>
                                                </View>
                                            </CardContent>
                                        </Card>
                                    </TouchableOpacity>
                                );
                            })}

                            {/* Simulator Block */}
                            {selectedDebt && (
                                <View style={{ position: 'relative' }}>
                                    <Card className="bg-emerald-500/10 border border-emerald-500/20 mt-8 rounded-[32px] overflow-hidden">
                                        {!PLAN_LIMITS[currentPlan].hasSimulator && (
                                            <View style={StyleSheet.absoluteFill} className="z-50 rounded-[32px] overflow-hidden">
                                                <BlurView
                                                    intensity={Platform.OS === 'ios' ? 30 : 80}
                                                    tint={isDark ? 'dark' : 'light'}
                                                    style={StyleSheet.absoluteFill}
                                                />
                                                <View className="flex-1 items-center justify-center p-6">
                                                    <View className="bg-zinc-900/10 p-4 rounded-full mb-4">
                                                        <LockIcon color={isDark ? '#FFFFFF' : '#000000'} size={32} />
                                                    </View>
                                                    <Text style={{ color: colors.textPrimary }} className="text-xl font-black text-center mb-2">Simulador Premium</Text>
                                                    <Text style={{ color: isDark ? '#A1A1AA' : '#71717A' }} className="text-sm font-medium text-center mb-8 px-4">
                                                        Calcula exactamente cuánto tiempo y dinero ahorras con pagos extra.
                                                    </Text>
                                                    <TouchableOpacity
                                                        style={{ backgroundColor: isDark ? '#FFFFFF' : '#000000' }}
                                                        className="px-8 py-4 rounded-full flex-row items-center gap-3 shadow-lg"
                                                        onPress={() => setShowPremiumModal(true)}
                                                    >
                                                        <Zap size={16} color={isDark ? '#000000' : '#FFFFFF'} />
                                                        <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-black uppercase tracking-widest text-xs">Desbloquear Simulador</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                        )}
                                        <CardContent className="p-8">
                                            <View className="flex-row items-center gap-4 mb-8">
                                                <View style={{ backgroundColor: isDark ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.05)' }} className="w-12 h-12 rounded-full items-center justify-center border border-emerald-500/10">
                                                    <Calculator color="#10B981" size={24} />
                                                </View>
                                                <View>
                                                    <Text className="text-emerald-500/60 text-[10px] font-black uppercase tracking-widest mb-2">ABONO EXTRA ÚNICO</Text>
                                                    <Text className="text-emerald-500 text-xl font-black">
                                                        {selectedDebt?.name || 'Cero Deudas'}
                                                    </Text>
                                                </View>
                                            </View>

                                            <View className="mb-10">
                                                <Text className="text-emerald-500/60 text-[10px] font-black uppercase tracking-widest mb-4">¿CUÁNTO EXTRA DESEAS ABONAR HOY?</Text>
                                                <View style={{ backgroundColor: isDark ? 'rgba(0, 0, 0, 0.3)' : '#FFFFFF' }} className="flex-row items-center p-6 rounded-3xl border-2 border-emerald-500/20 shadow-sm">
                                                    <Text className="text-emerald-400 text-3xl font-black mr-3">$</Text>
                                                    <TextInput
                                                        style={{ color: isDark ? '#FFFFFF' : '#059669' }}
                                                        className="flex-1 text-4xl font-black"
                                                        keyboardType="numeric"
                                                        placeholder="0"
                                                        placeholderTextColor={isDark ? 'rgba(16, 185, 129, 0.2)' : '#D1FAE5'}
                                                        value={extraPayment}
                                                        onChangeText={setExtraPayment}
                                                    />
                                                    <View className="gap-1 opacity-40">
                                                        <ChevronUp size={16} color={isDark ? '#F0FDF4' : '#059669'} />
                                                        <ChevronDown size={16} color={isDark ? '#F0FDF4' : '#059669'} />
                                                    </View>
                                                </View>
                                            </View>

                                            <View className="gap-6 mb-10 pt-4 border-t border-emerald-500/10">
                                                <View className="flex-row justify-between items-center">
                                                    <Text className="text-emerald-500/50 text-base font-medium">Liquidación actual</Text>
                                                    <Text className="text-emerald-500 text-base font-black">{currentStats.months} meses</Text>
                                                </View>
                                                <View className="flex-row justify-between items-center">
                                                    <Text className="text-emerald-400 text-lg font-black">Nueva liquidación</Text>
                                                    <Text className="text-emerald-400 text-lg font-black">{acceleratedStats.months} meses</Text>
                                                </View>
                                            </View>

                                            {monthsSaved > 0 && (
                                                <View style={{ backgroundColor: isDark ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.05)' }} className="p-6 rounded-[32px] flex-row items-center gap-5 border border-emerald-500/10 mb-8 shadow-2xl">
                                                    <View className="bg-emerald-500/20 p-3 rounded-2xl">
                                                        <Flame color="#10B981" size={28} />
                                                    </View>
                                                    <View>
                                                        <Text className="text-emerald-500/60 text-[10px] font-black uppercase tracking-widest mb-1">MESES AHORRADOS</Text>
                                                        <Text className="text-emerald-500 text-2xl font-black tracking-tight">{monthsSaved} meses!</Text>
                                                    </View>
                                                </View>
                                            )}



                                            <TouchableOpacity
                                                onPress={handleApplyExtraPayment}
                                                style={{ backgroundColor: isDark ? '#FFFFFF' : '#000000' }}
                                                className="mt-8 p-6 rounded-[32px] flex-row items-center justify-center gap-3 shadow-2xl"
                                                activeOpacity={0.8}
                                            >
                                                <Zap size={22} color={isDark ? '#000000' : '#FFFFFF'} fill={isDark ? '#000000' : '#FFFFFF'} />
                                                <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-black uppercase tracking-widest text-sm">Aplicar Pago Extra</Text>
                                            </TouchableOpacity>
                                        </CardContent>
                                    </Card>
                                </View>
                            )}
                        </View>
                    ) : (
                        <View>
                            {/* Buckets Distribution */}
                            <View className="mb-10 items-center pt-4">
                                <View className="h-6 w-full bg-surface rounded-full overflow-hidden flex-row border border-border">
                                    {/* Fixed Costs Section */}
                                    <View
                                        style={{ width: `${Math.min(100, (totals.fixedCosts / totals.totalIncome) * 100)}%` }}
                                        className="h-full bg-yellow-400"
                                    />
                                    {/* Buckets Sections */}
                                    {buckets.map(b => (
                                        <View
                                            key={b.id}
                                            style={{ width: `${b.percentage}%` }}
                                            className={cn("h-full", b.color)}
                                        />
                                    ))}
                                </View>
                                <View className="flex-row justify-between w-full mt-4 px-2">
                                    <View>
                                        <View className="flex-row items-center gap-1.5 mb-1">
                                            <View className="w-2 h-2 rounded-full bg-yellow-400" />
                                            <Text style={{ color: isDark ? '#FFFFFF' : '#71717A' }} className="text-[10px] uppercase font-black tracking-widest">Gastos Fijos</Text>
                                        </View>
                                        <Text style={{ color: isDark ? '#FFFFFF' : '#18181B' }} className="text-xl font-black">{formatCurrency(totals.fixedCosts)}</Text>
                                    </View>
                                    <View className="items-end">
                                        <Text style={{ color: isDark ? '#FFFFFF' : '#71717A' }} className="text-[10px] uppercase font-black tracking-widest">{freeToSpend < 0 ? 'Déficit' : 'Libre'}</Text>
                                        <Text className={cn("text-xl font-black", freeToSpend < 0 ? "text-rose-500" : "text-emerald-500")}>
                                            {formatCurrency(freeToSpend)}
                                        </Text>
                                    </View>
                                </View>
                                <View className="flex-row items-center gap-2 mt-2 px-2 self-start">
                                    <View className="w-2 h-2 rounded-full bg-yellow-400" />
                                    <Text style={{ color: isDark ? '#A1A1AA' : '#71717A' }} className="text-[9px] font-bold uppercase">Gastos Fijos</Text>
                                    <View className="w-2 h-2 rounded-full bg-emerald-500" />
                                    <Text style={{ color: isDark ? '#A1A1AA' : '#71717A' }} className="text-[9px] font-bold uppercase">Buckets</Text>
                                </View>
                                {freeToSpend < 0 && (
                                    <View className="mt-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex-row items-center gap-3 w-full">
                                        <Info size={16} color="#f43f5e" />
                                        <Text className="text-rose-500 text-[10px] font-bold flex-1">
                                            Tus buckets y gastos fijos exceden tus ingresos. Considera reducir porcentajes de ahorro o gastos.
                                        </Text>
                                    </View>
                                )}
                            </View>

                            {/* Buckets List */}
                            {buckets.map((bucket, i) => (
                                <Swipeable
                                    key={bucket.id}
                                    containerStyle={{ marginBottom: 32 }}
                                    renderRightActions={() => (
                                        <TouchableOpacity
                                            onPress={() => {
                                                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                                                Alert.alert(
                                                    "Eliminar Bucket",
                                                    `¿Estás seguro de que deseas eliminar el bucket "${bucket.name}"?`,
                                                    [
                                                        { text: "Cancelar", style: "cancel" },
                                                        {
                                                            text: "Eliminar",
                                                            style: "destructive",
                                                            onPress: () => {
                                                                handleDeleteBucket(bucket.id);
                                                                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                                                            }
                                                        }
                                                    ]
                                                );
                                            }}
                                            className="bg-red-500 justify-center items-center w-20 rounded-[32px] ml-4"
                                        >
                                            <Trash2 color="white" size={24} />
                                        </TouchableOpacity>
                                    )}
                                >
                                    <View className="p-8 bg-surface rounded-[40px] border border-border">
                                        <View className="flex-row justify-between items-end mb-4 px-1">
                                            <View className="flex-row items-center gap-3">
                                                <View className={cn("w-3 h-3 rounded-full", bucket.color)} />
                                                <Text style={{ color: isDark ? '#FFFFFF' : '#18181B' }} className="font-black text-lg">{bucket.name}</Text>
                                            </View>
                                            <Text style={{ color: isDark ? '#A1A1AA' : '#71717A' }} className="font-bold">{formatCurrency((totalIncome * bucket.percentage) / 100)}/mes</Text>
                                        </View>
                                        <View className="h-2.5 bg-surface-hover rounded-full overflow-hidden mb-2">
                                            <View style={{ width: `${bucket.percentage}%` }} className={cn("h-full", bucket.color)} />
                                        </View>
                                        <View className="flex-row justify-between">
                                            <Text style={{ color: isDark ? '#FFFFFF' : '#71717A' }} className="text-[10px] font-black uppercase tracking-widest">{bucket.percentage}% Asignación</Text>
                                            <TouchableOpacity onPress={() => {
                                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                                setEditingBucket(bucket);
                                                setShowAddBucket(true);
                                            }}>
                                                <Text style={{ color: isDark ? '#FFFFFF' : '#71717A' }} className="text-[10px] font-black uppercase tracking-widest">Editar</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </Swipeable>
                            ))}

                            {/* Projection Selector */}
                            <View className="mt-4 p-8 bg-surface rounded-[40px] border border-border">
                                <View className="flex-row items-center gap-3 mb-6">
                                    <TrendingUp color="#3b82f6" size={24} />
                                    <Text style={{ color: isDark ? '#FFFFFF' : '#18181B' }} className="font-black text-lg tracking-tight">Crecimiento Futuro</Text>
                                </View>

                                <View className="flex-row gap-2 mb-8">
                                    {[3, 6, 12, 24].map(m => {
                                        const isLocked = m > PLAN_LIMITS[currentPlan].timelineMonths;
                                        return (
                                            <TouchableOpacity
                                                key={m}
                                                onPress={() => {
                                                    if (isLocked) {
                                                        setPremiumFeature({ name: 'Línea de Tiempo', limit: PLAN_LIMITS[currentPlan].timelineMonths });
                                                        setShowPremiumModal(true);
                                                    } else {
                                                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                                        setProjectionMonths(m);
                                                    }
                                                }}
                                                style={{
                                                    backgroundColor: projectionMonths === m
                                                        ? (isDark ? '#FFFFFF' : '#000000')
                                                        : (isDark ? '#18181B' : '#F4F4F5'),
                                                    opacity: isLocked ? 0.3 : 1
                                                }}
                                                className="flex-1 py-3 rounded-2xl items-center"
                                            >
                                                <View className="flex-row items-center gap-1">
                                                    <Text
                                                        style={{
                                                            color: projectionMonths === m
                                                                ? (isDark ? '#000000' : '#FFFFFF')
                                                                : (isDark ? '#52525B' : '#71717A')
                                                        }}
                                                        className="font-black text-xs"
                                                    >
                                                        {m}M
                                                    </Text>
                                                    {isLocked && <LockIcon size={8} color={isDark ? '#52525B' : '#71717A'} />}
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>

                                <View className="space-y-4">
                                    {buckets.map(b => (
                                        <View key={b.id} className="flex-row justify-between items-center py-2 border-b border-border">
                                            <Text style={{ color: isDark ? '#FFFFFF' : '#71717A' }} className="font-bold">{b.name}</Text>
                                            <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="font-black text-base">{formatCurrency(((totalIncome * b.percentage) / 100) * projectionMonths)}</Text>
                                        </View>
                                    ))}
                                    <View className="flex-row justify-between items-center pt-4">
                                        <Text style={{ color: isDark ? '#FFFFFF' : '#18181B' }} className="text-[10px] font-black uppercase tracking-widest">Total Proyectado</Text>
                                        <Text className="text-blue-500 font-black text-2xl">
                                            {formatCurrency(((totalIncome * totalAllocatedPercent) / 100) * projectionMonths)}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </View>
                    )}
                </ScrollView>
            </View >

            <AddBucketModal
                isOpen={showAddBucket}
                onClose={() => {
                    setShowAddBucket(false);
                    setEditingBucket(null);
                }}
                onSubmit={handleAddBucket}
                onDelete={handleDeleteBucket}
                initialData={editingBucket}
            />

            <PremiumFeatureModal
                isOpen={showPremiumModal}
                onClose={() => setShowPremiumModal(false)}
                featureName={premiumFeature.name}
                limitValue={premiumFeature.limit}
            />
        </KeyboardAvoidingView >
    );
}

