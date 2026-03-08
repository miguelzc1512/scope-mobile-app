import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, Platform, TouchableOpacity, TextInput, KeyboardAvoidingView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, CardContent } from '../../components/ui/Card';
import { Plus, Eye, EyeOff, TrendingUp, ChevronRight, Calculator, Trophy, Flame, Info, DollarSign } from 'lucide-react-native';
import { formatCurrency } from '../../utils/currency';
import { useAppStore, getTotalIncome } from '../../store/appStore';
import { useColorScheme } from 'nativewind';
import { Colors } from '../../utils/theme';
import { LiquidGlass } from '../../components/ui/LiquidGlass';
import * as Haptics from 'expo-haptics';
import { cn } from '../../utils/cn';
import { Commitment, Bucket } from '../../types';
import { AddBucketModal } from '../../components/commitments/AddBucketModal';

export default function PlannerScreen() {
    const { isGhostMode, toggleGhostMode, commitments, buckets, incomes, updateBucket, setBuckets } = useAppStore();
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';
    const theme = isDark ? Colors.dark : Colors.light;
    const totalIncome = useMemo(() => getTotalIncome(incomes), [incomes]);
    const insets = useSafeAreaInsets();
    const [activeTab, setActiveTab] = useState<'strategy' | 'buckets'>('strategy');
    const [strategy, setStrategy] = useState<'snowball' | 'avalanche'>('snowball');
    const [showAddBucket, setShowAddBucket] = useState(false);

    // Simulator State
    const [selectedDebtId, setSelectedDebtId] = useState<string | null>(null);
    const [extraPayment, setExtraPayment] = useState<string>('');
    const [projectionMonths, setProjectionMonths] = useState(12);

    const debts = commitments.filter(c => c.type === 'debt' && c.active);

    // Sorting Logic
    const sortedDebts = [...debts].sort((a, b) => {
        if (strategy === 'snowball') {
            return (a.totalAmount || 0) - (b.totalAmount || 0);
        } else {
            return (b.interestRate || 0) - (a.interestRate || 0);
        }
    });

    useEffect(() => {
        if (!selectedDebtId && sortedDebts.length > 0) {
            setSelectedDebtId(sortedDebts[0].id || null);
        }
    }, [sortedDebts]);

    const selectedDebt = sortedDebts.find(d => d.id === selectedDebtId);

    // Payoff Math
    const calculatePayoff = (debt: Commitment, extra: number) => {
        if (!debt || debt.monthlyAmount <= 0) return { months: 0 };
        const balance = debt.totalAmount || 0;
        const months = Math.ceil(Math.max(0, balance - extra) / debt.monthlyAmount);
        return { months };
    };

    const currentStats = selectedDebt ? calculatePayoff(selectedDebt, 0) : { months: 0 };
    const extraNum = parseFloat(extraPayment) || 0;
    const acceleratedStats = selectedDebt ? calculatePayoff(selectedDebt, extraNum) : { months: 0 };
    const monthsSaved = Math.max(0, currentStats.months - acceleratedStats.months);

    // Buckets Math
    const fixedCosts = commitments.reduce((acc, c) => c.active ? acc + c.monthlyAmount : acc, 0);
    const freeToSpend = Math.max(0, totalIncome - fixedCosts);
    const totalAllocatedPercent = buckets.reduce((acc, b) => acc + b.percentage, 0);

    const handleAddBucket = (newBucket: { name: string; percentage: number; color: string }) => {
        const bucketWithId: Bucket = {
            ...newBucket,
            id: `b${Date.now()}`
        };
        setBuckets([...buckets, bucketWithId]);
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className="flex-1 bg-background"
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
            <View className="flex-1 bg-background">
                {/* Header */}
                <View
                    style={{ paddingTop: Platform.OS === 'android' ? 32 : insets.top }}
                    className="absolute top-0 left-0 right-0 z-10 flex-row items-center justify-between px-4 pb-4"
                >
                    <LiquidGlass
                        intensity={100}
                        tint={"systemThinMaterialDark"}
                        borderRadius={32}
                        className="flex-row items-center px-8 h-[64px]"
                    >
                        <Text className="text-2xl font-extrabold text-primary tracking-tight">Planner</Text>
                    </LiquidGlass>

                    <LiquidGlass
                        intensity={100}
                        tint={"systemThinMaterialDark"}
                        borderRadius={32}
                        className="flex-row items-center gap-6 px-6 h-[64px]"
                    >
                        <TouchableOpacity className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center" onPress={() => toggleGhostMode()}>
                            {isGhostMode ? <EyeOff color={theme.textPrimary} size={20} /> : <Eye color={theme.textPrimary} size={20} />}
                        </TouchableOpacity>
                        {activeTab === 'buckets' && (
                            <TouchableOpacity
                                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setShowAddBucket(true); }}
                                className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                            >
                                <Plus color={theme.textPrimary} size={20} />
                            </TouchableOpacity>
                        )}
                    </LiquidGlass>
                </View>

                <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false} keyboardDismissMode="on-drag" contentContainerStyle={{ paddingTop: insets.top + 100, paddingBottom: 120 }}>
                    {/* Tabs */}
                    <View className="flex-row mb-6 gap-2 bg-surface p-1.5 rounded-[24px] border border-border">
                        <TouchableOpacity
                            onPress={() => { Haptics.selectionAsync(); setActiveTab('strategy'); }}
                            className={`flex-1 py-3 items-center rounded-2xl ${activeTab === 'strategy' ? 'bg-primary' : 'bg-transparent'}`}
                        >
                            <Text className={`font-bold text-xs uppercase tracking-widest ${activeTab === 'strategy' ? 'text-background' : 'text-secondary'}`}>Estrategia</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => { Haptics.selectionAsync(); setActiveTab('buckets'); }}
                            className={`flex-1 py-3 items-center rounded-2xl ${activeTab === 'buckets' ? 'bg-primary' : 'bg-transparent'}`}
                        >
                            <Text className={`font-bold text-xs uppercase tracking-widest ${activeTab === 'buckets' ? 'text-background' : 'text-secondary'}`}>Buckets</Text>
                        </TouchableOpacity>
                    </View>

                    {activeTab === 'strategy' ? (
                        <View>
                            {/* Strategy Toggles */}
                            <View className="flex-row gap-2 mb-8">
                                <TouchableOpacity
                                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setStrategy('snowball'); }}
                                    className={cn("flex-1 py-4 rounded-3xl border items-center justify-center gap-2", strategy === 'snowball' ? "bg-primary border-primary" : "bg-transparent border-border")}
                                >
                                    <Trophy size={18} color={strategy === 'snowball' ? theme.background : theme.textSecondary} />
                                    <Text className={cn("font-black text-[10px] uppercase tracking-widest", strategy === 'snowball' ? "text-background" : "text-secondary")}>Snowball</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setStrategy('avalanche'); }}
                                    className={cn("flex-1 py-4 rounded-3xl border items-center justify-center gap-2", strategy === 'avalanche' ? "bg-primary border-primary" : "bg-transparent border-border")}
                                >
                                    <Flame size={18} color={strategy === 'avalanche' ? theme.background : theme.textSecondary} />
                                    <Text className={cn("font-black text-[10px] uppercase tracking-widest", strategy === 'avalanche' ? "text-background" : "text-secondary")}>Avalanche</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Debt List */}
                            <Text className="text-[10px] font-black text-secondary uppercase tracking-widest mb-4 ml-2">Orden de Pago Recomendado</Text>
                            {sortedDebts.map((debt, i) => {
                                const isSelected = selectedDebtId === debt.id;
                                return (
                                    <TouchableOpacity
                                        key={debt.id}
                                        onPress={() => { Haptics.selectionAsync(); setSelectedDebtId(debt.id || null); }}
                                        activeOpacity={0.9}
                                    >
                                        <Card className={cn("border-0 mb-3 overflow-hidden", isSelected ? "bg-primary" : "bg-surface")}>
                                            <CardContent className="p-5 flex-row items-center justify-between">
                                                <View className="flex-row items-center flex-1">
                                                    <View className={cn("w-10 h-10 rounded-full items-center justify-center mr-4", isSelected ? "bg-background" : "bg-surface-hover")}>
                                                        <Text className={cn("font-black", isSelected ? "text-primary" : "text-secondary")}>{i + 1}</Text>
                                                    </View>
                                                    <View>
                                                        <View className="flex-row items-center">
                                                            <Text className={cn("font-black text-base", isSelected ? "text-background" : "text-primary")}>{debt.name}</Text>
                                                            {i === 0 && (
                                                                <View className={cn("ml-2 px-2 py-0.5 rounded-full", isSelected ? "bg-background/20" : "bg-emerald-500/20")}>
                                                                    <Text className={cn("text-[8px] font-black uppercase tracking-tighter", isSelected ? "text-background" : "text-emerald-500")}>Pagar Primero</Text>
                                                                </View>
                                                            )}
                                                        </View>
                                                        <Text className={cn("text-[11px] font-bold mt-0.5", isSelected ? "text-background/60" : "text-secondary")}>
                                                            APR: {debt.interestRate}% • Balance: {formatCurrency(debt.totalAmount || 0)}
                                                        </Text>
                                                    </View>
                                                </View>
                                                <ChevronRight size={18} color={isSelected ? theme.background : theme.border} />
                                            </CardContent>
                                        </Card>
                                    </TouchableOpacity>
                                );
                            })}

                            {/* Simulator Block */}
                            {selectedDebt && (
                                <Card className="bg-emerald-950/20 border border-emerald-900/30 mt-6 rounded-[32px]">
                                    <CardContent className="p-6">
                                        <View className="flex-row items-center gap-4 mb-6">
                                            <View className="bg-emerald-500/20 p-3 rounded-2xl">
                                                <Calculator color="#34d399" size={24} />
                                            </View>
                                            <View>
                                                <Text className="text-emerald-400 font-black text-sm uppercase tracking-widest">Simulador: {selectedDebt.name}</Text>
                                                <Text className="text-emerald-500/60 text-[10px] font-bold">Calcula cuánto tiempo ahorrarás</Text>
                                            </View>
                                        </View>

                                        <View className="bg-emerald-500/5 rounded-2xl p-4 border border-emerald-500/10 mb-6">
                                            <Text className="text-emerald-500/50 text-[10px] font-black uppercase tracking-widest mb-2">Pago Extra Mensual</Text>
                                            <View className="flex-row items-center font-black">
                                                <Text className="text-emerald-400 text-3xl font-black mr-2">$</Text>
                                                <TextInput
                                                    className="flex-1 text-emerald-400 text-3xl font-black"
                                                    keyboardType="numeric"
                                                    placeholder="0"
                                                    placeholderTextColor="#065f46"
                                                    value={extraPayment}
                                                    onChangeText={setExtraPayment}
                                                />
                                            </View>
                                        </View>

                                        <View className="flex-row justify-between pt-4 border-t border-emerald-900/20">
                                            <View>
                                                <Text className="text-emerald-500/50 text-[10px] font-black uppercase tracking-widest">Pago Actual</Text>
                                                <Text className="text-primary font-black text-lg">{currentStats.months} m</Text>
                                            </View>
                                            <View className="items-end">
                                                <Text className="text-emerald-500/50 text-[10px] font-black uppercase tracking-widest">Con Extra</Text>
                                                <Text className="text-emerald-400 font-black text-lg">{acceleratedStats.months} m</Text>
                                            </View>
                                        </View>

                                        {monthsSaved > 0 && (
                                            <View className="mt-6 bg-emerald-500 p-4 rounded-2xl flex-row items-center justify-center gap-2">
                                                <TrendingUp size={20} color="black" />
                                                <Text className="text-black font-black uppercase tracking-widest text-xs">¡Ahorras {monthsSaved} meses!</Text>
                                            </View>
                                        )}
                                    </CardContent>
                                </Card>
                            )}
                        </View>
                    ) : (
                        <View>
                            {/* Buckets Distribution */}
                            <View className="mb-10 items-center pt-4">
                                <View className="h-6 w-full bg-surface rounded-full overflow-hidden flex-row border border-border">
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
                                        <Text className="text-secondary text-[10px] uppercase font-black tracking-widest">Libre para Ahorrar</Text>
                                        <Text className="text-primary text-xl font-black">{formatCurrency(freeToSpend)}</Text>
                                    </View>
                                    <View className="items-end">
                                        <Text className="text-secondary text-[10px] uppercase font-black tracking-widest">Asignado</Text>
                                        <Text className={cn("text-xl font-black", totalAllocatedPercent > 100 ? "text-rose-500" : "text-emerald-500")}>
                                            {totalAllocatedPercent}%
                                        </Text>
                                    </View>
                                </View>
                            </View>

                            {/* Buckets List */}
                            {buckets.map((bucket, i) => (
                                <View key={bucket.id} className="mb-8">
                                    <View className="flex-row justify-between items-end mb-4 px-1">
                                        <View className="flex-row items-center gap-3">
                                            <View className={cn("w-3 h-3 rounded-full", bucket.color)} />
                                            <Text className="text-primary font-black text-lg">{bucket.name}</Text>
                                        </View>
                                        <Text className="text-secondary font-bold">{formatCurrency((freeToSpend * bucket.percentage) / 100)}/mes</Text>
                                    </View>
                                    <View className="h-2.5 bg-surface-hover rounded-full overflow-hidden mb-2">
                                        <View style={{ width: `${bucket.percentage}%` }} className={cn("h-full", bucket.color)} />
                                    </View>
                                    <View className="flex-row justify-between">
                                        <Text className="text-secondary text-[10px] font-black uppercase tracking-widest">{bucket.percentage}% Asignación</Text>
                                        <TouchableOpacity>
                                            <Text className="text-secondary text-[10px] font-black uppercase tracking-widest">Editar</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ))}

                            {/* Projection Selector */}
                            <View className="mt-4 p-8 bg-surface rounded-[40px] border border-border">
                                <View className="flex-row items-center gap-3 mb-6">
                                    <TrendingUp color="#3b82f6" size={24} />
                                    <Text className="text-primary font-black text-lg tracking-tight">Crecimiento Futuro</Text>
                                </View>

                                <View className="flex-row gap-2 mb-8">
                                    {[3, 6, 12, 24].map(m => (
                                        <TouchableOpacity
                                            key={m}
                                            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setProjectionMonths(m); }}
                                            className={cn("flex-1 py-3 rounded-2xl items-center", projectionMonths === m ? "bg-primary" : "bg-surface-hover")}
                                        >
                                            <Text className={cn("font-black text-xs", projectionMonths === m ? "text-background" : "text-secondary")}>{m}M</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <View className="space-y-4">
                                    {buckets.map(b => (
                                        <View key={b.id} className="flex-row justify-between items-center py-2 border-b border-zinc-800/50">
                                            <Text className="text-zinc-400 font-bold">{b.name}</Text>
                                            <Text className="text-white font-black text-base">{formatCurrency(((freeToSpend * b.percentage) / 100) * projectionMonths)}</Text>
                                        </View>
                                    ))}
                                    <View className="flex-row justify-between items-center pt-4">
                                        <Text className="text-primary font-black uppercase tracking-widest text-[10px]">Total Proyectado</Text>
                                        <Text className="text-blue-500 font-black text-2xl">
                                            {formatCurrency(((freeToSpend * totalAllocatedPercent) / 100) * projectionMonths)}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </View>
                    )}
                </ScrollView>
            </View>

            <AddBucketModal
                isOpen={showAddBucket}
                onClose={() => setShowAddBucket(false)}
                onSubmit={handleAddBucket}
            />
        </KeyboardAvoidingView>
    );
}

