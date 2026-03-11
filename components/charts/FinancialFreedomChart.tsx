import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { CartesianChart, Area, Line, useChartPressState } from 'victory-native';
import { LinearGradient, vec, Circle, useFont, Skia, Path } from '@shopify/react-native-skia';
import { useAnimatedReaction, runOnJS, useDerivedValue, SharedValue } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Lock } from 'lucide-react-native';

import { formatCurrency } from '../../utils/currency';
import { Commitment, Bucket } from '../../types';
import { isCommitmentActiveInMonth } from '../../utils/financeUtils';
import { useAppStore } from '../../store/appStore';
import { useTheme } from '../../context/ThemeContext';
import { PLAN_LIMITS } from '../../utils/planLimits';
import { PremiumFeatureModal } from '../ui/PremiumFeatureModal';

interface FinancialFreedomChartProps {
    commitments: Commitment[];
    buckets: Bucket[];
    monthlyIncome: number;
    months?: number;
    onPeriodChange?: (months: number) => void;
}


const ActiveIndicatorLine = ({ xPosition, top, bottom, isDark }: { xPosition: SharedValue<number>, top: number, bottom: number, isDark: boolean }) => {
    const path = useDerivedValue(() => {
        const p = Skia.Path.Make();
        p.moveTo(xPosition.value, top);
        p.lineTo(xPosition.value, bottom);
        return p;
    }, [xPosition, top, bottom]);

    return <Path path={path} color={isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.4)"} strokeWidth={1} style="stroke" />;
};

export function FinancialFreedomChart({ commitments, buckets, monthlyIncome, months = 12, onPeriodChange }: FinancialFreedomChartProps) {

    const font = useFont(require('../../assets/fonts/Roboto-Regular.ttf'), 10);
    const { currentPlan } = useAppStore();
    const { isDark } = useTheme();

    const planLimit = PLAN_LIMITS[currentPlan]?.timelineMonths || 6;
    const initialMonths = Math.min(months === 3 ? 6 : months, planLimit);
    const [projectionMonths, setProjectionMonths] = useState(initialMonths);
    const [activeData, setActiveData] = useState({ name: '', Free: 0, Debts: 0, Subscriptions: 0 });
    const [showPremiumModal, setShowPremiumModal] = useState(false);
    const [premiumFeature, setPremiumFeature] = useState({ name: '', limit: 0 });

    useEffect(() => {
        setProjectionMonths(Math.min(months === 3 ? 6 : months, planLimit));
    }, [months, planLimit]);

    useEffect(() => {
        if (onPeriodChange) {
            onPeriodChange(projectionMonths);
        }
    }, [projectionMonths, onPeriodChange]);

    const { state, isActive } = useChartPressState({
        x: "",
        y: { Free: 0, Debts: 0, Subscriptions: 0 }
    });

    const data = useMemo(() => {
        const currentDate = new Date();
        const result = [];
        for (let i = 0; i < projectionMonths; i++) {
            const targetDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
            const monthName = targetDate.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }).replace(" ", " '");
            let monthlyDebt = 0;
            let monthlySubs = 0;

            commitments.forEach(c => {
                if (isCommitmentActiveInMonth(c, targetDate.getMonth(), targetDate.getFullYear())) {
                    if (c.type === 'subscription') monthlySubs += c.monthlyAmount;
                    else monthlyDebt += c.monthlyAmount;
                }
            });

            const bucketsTotal = buckets.reduce((acc, b) => acc + (monthlyIncome * (b.percentage / 100)), 0);

            result.push({
                name: i === 0 ? 'Hoy' : monthName,
                Subscriptions: monthlySubs,
                Debts: monthlyDebt,
                Free: Math.max(0, monthlyIncome - monthlyDebt - monthlySubs - bucketsTotal)
            });
        }
        return result;
    }, [commitments, buckets, monthlyIncome, projectionMonths]);


    useEffect(() => {
        if (!isActive) {
            setActiveData({ name: '', Free: 0, Debts: 0, Subscriptions: 0 });
        }
    }, [isActive]);

    useAnimatedReaction(
        () => state.x.value.value,
        (currentX, previousX) => {
            if (currentX !== previousX && currentX !== '') {
                runOnJS(Haptics.selectionAsync)();
                runOnJS(setActiveData)({
                    name: String(currentX),
                    Free: Number(state.y.Free.value.value),
                    Debts: Number(state.y.Debts.value.value),
                    Subscriptions: Number(state.y.Subscriptions.value.value),
                });
            }
        }
    );

    if (monthlyIncome === 0 || !font) return null;

    const displayData = isActive && activeData.name !== '' ? activeData : data[0];
    const totalGastos = displayData.Debts + displayData.Subscriptions;

    return (
        <View className="w-full mt-2 relative">
            <View className="px-2 mb-4">
                <Text className="text-zinc-500 dark:text-zinc-400 text-sm font-bold tracking-widest uppercase">Gasto Proyectado</Text>
                <Text className="text-black dark:text-white text-4xl font-black mt-1">{formatCurrency(totalGastos)}</Text>

                {/* Leyenda Expandida */}
                <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                    <Text className="text-zinc-500 font-bold text-xs">{displayData.name}</Text>
                    <Text className="text-zinc-700 font-bold text-xs">•</Text>

                    <View className="flex-row items-center gap-1">
                        <View className="w-2 h-2 rounded-full bg-emerald-500" />
                        <Text className="text-emerald-500 font-bold text-[10px]">Libre: {formatCurrency(displayData.Free)}</Text>
                    </View>

                    <View className="flex-row items-center gap-1">
                        <View className="w-2 h-2 rounded-full bg-rose-500" />
                        <Text className="text-rose-500 font-bold text-[10px]">Gastos: {formatCurrency(displayData.Debts)}</Text>
                    </View>

                    <View className="flex-row items-center gap-1">
                        <View className="w-2 h-2 rounded-full bg-amber-500" />
                        <Text className="text-amber-500 font-bold text-[10px]">Subs: {formatCurrency(displayData.Subscriptions)}</Text>
                    </View>
                </View>
            </View>

            <View className="w-full h-[220px]">
                <CartesianChart
                    key={`chart-${projectionMonths}`}
                    data={data}
                    xKey="name"
                    yKeys={["Free", "Debts", "Subscriptions"]}
                    domainPadding={{ left: 10, right: 10, top: 20, bottom: 10 }}
                    gestureLongPressDelay={0}
                    chartPressState={state}
                    axisOptions={{
                        font,
                        tickCount: 5,
                        labelColor: "#a1a1aa",
                        lineColor: "transparent",
                    }}
                >
                    {({ points, chartBounds }) => (
                        <>
                            <Area points={points.Free} y0={chartBounds.bottom} curveType="monotoneX">
                                <LinearGradient start={vec(0, 0)} end={vec(0, chartBounds.bottom)} colors={["#10b98133", "transparent"]} />
                            </Area>
                            <Line points={points.Free} color="#10b981" strokeWidth={3} curveType="monotoneX" />

                            <Area points={points.Debts} y0={chartBounds.bottom} curveType="monotoneX">
                                <LinearGradient start={vec(0, 0)} end={vec(0, chartBounds.bottom)} colors={["#f43f5e33", "transparent"]} />
                            </Area>
                            <Line points={points.Debts} color="#f43f5e" strokeWidth={3} curveType="monotoneX" />

                            <Area points={points.Subscriptions} y0={chartBounds.bottom} curveType="monotoneX">
                                <LinearGradient start={vec(0, 0)} end={vec(0, chartBounds.bottom)} colors={["#f59e0b33", "transparent"]} />
                            </Area>
                            <Line points={points.Subscriptions} color="#f59e0b" strokeWidth={3} curveType="monotoneX" />

                            {isActive && (
                                <>
                                    <ActiveIndicatorLine xPosition={state.x.position} top={chartBounds.top} bottom={chartBounds.bottom} isDark={isDark} />
                                    <Circle cx={state.x.position} cy={state.y.Free.position} r={5} color="#10b981" />
                                    <Circle cx={state.x.position} cy={state.y.Debts.position} r={5} color="#f43f5e" />
                                    <Circle cx={state.x.position} cy={state.y.Subscriptions.position} r={5} color="#f59e0b" />
                                    <Circle cx={state.x.position} cy={state.y.Free.position} r={2} color="white" />
                                </>
                            )}
                        </>
                    )}
                </CartesianChart>
            </View>

            {/* Selector de meses (6, 12, 24) */}
            <View className="flex-row items-center justify-center mx-2 mt-6 mb-2">
                {[6, 12, 24].map(m => {
                    const isLocked = m > PLAN_LIMITS[currentPlan].timelineMonths;
                    const isSelected = projectionMonths === m;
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
                            className={`flex-1 max-w-[80px] mx-1 py-1.5 rounded-full items-center justify-center flex-row ${isSelected ? 'bg-zinc-800' : 'bg-transparent'}`}
                            activeOpacity={0.7}
                        >
                            <Text className={`font-bold text-xs ${isSelected ? 'text-white' : 'text-zinc-500'}`}>
                                {m}M
                            </Text>
                            {isLocked && <Lock size={10} color="#71717A" className="ml-1" />}
                        </TouchableOpacity>
                    );
                })}
            </View>

            <PremiumFeatureModal
                isOpen={showPremiumModal}
                onClose={() => setShowPremiumModal(false)}
                featureName="Proyecciones a largo plazo"
                message="Actualiza a Pro o Elite para ver proyecciones financieras a 12 y 24 meses."
            />
        </View>
    );
}