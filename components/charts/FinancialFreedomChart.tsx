import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { CartesianChart, Area, Line, useChartPressState } from 'victory-native';
import { LinearGradient, vec, Circle, useFont } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import { formatCurrency } from '../../utils/currency';
import * as Haptics from 'expo-haptics';

// Dummy type for now, replace with your actual Commitment type
export interface Commitment {
    id: string;
    type?: 'subscription' | 'debt';
    monthlyAmount: number;
    startDate: string | Date;
    totalMonths: number;
}

interface FinancialFreedomChartProps {
    commitments: Commitment[];
    monthlyIncome: number;
    months?: number;
}

export function FinancialFreedomChart({ commitments, monthlyIncome, months = 24 }: FinancialFreedomChartProps) {
    const font = useFont(require('../../assets/fonts/Roboto-Regular.ttf'), 10);

    const data = useMemo(() => {
        const projectionMonths = months;
        const currentDate = new Date();
        const result = [];

        for (let i = 0; i < projectionMonths; i++) {
            const targetDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
            const monthName = targetDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }).replace(" ", " '");

            let monthlyDebt = 0;
            let monthlySubs = 0;

            commitments.forEach(c => {
                if (c.type === 'subscription') {
                    monthlySubs += c.monthlyAmount;
                } else {
                    const start = new Date(c.startDate);
                    const monthsSinceStart = (targetDate.getFullYear() - start.getFullYear()) * 12 + (targetDate.getMonth() - start.getMonth());

                    if (monthsSinceStart >= 0 && monthsSinceStart < c.totalMonths) {
                        monthlyDebt += c.monthlyAmount;
                    }
                }
            });

            result.push({
                name: i === 0 ? 'Now' : monthName,
                Subscriptions: monthlySubs,
                Debts: monthlyDebt,
                Free: Math.max(0, monthlyIncome - monthlyDebt - monthlySubs)
            });
        }
        return result;
    }, [commitments, monthlyIncome, months]);

    const { state, isActive } = useChartPressState({ x: 0, y: { Free: 0, Debts: 0, Subscriptions: 0 } });

    // Trigger haptic feedback when scrub position changes
    useDerivedValue(() => {
        if (isActive) {
            // Ideally we'd only trigger on index change, but derived values run frequently
            // A more complex implementation would throttle this or tie it to exact data points
        }
    }, [isActive]);

    if (monthlyIncome === 0) return null;

    const chartWidth = Math.max(months * 40, 400); // 40px per month, minimum 400px

    return (
        <View className="w-full h-[300px] mt-4">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
                <View style={{ width: chartWidth, height: '100%' }}>
                    <CartesianChart
                        data={data}
                        xKey="name"
                        yKeys={["Free", "Debts", "Subscriptions"]}
                        domainPadding={{ left: 10, right: 10, top: 10, bottom: 10 }}
                        axisOptions={{
                            font,
                            tickCount: 6,
                            labelColor: "#a1a1aa",
                            lineColor: "transparent",
                        }}
                    >
                        {({ points, chartBounds }) => (
                            <>
                                {/* Free Line */}
                                <Area
                                    points={points.Free}
                                    y0={chartBounds.bottom}
                                    animate={{ type: "timing", duration: 500 }}
                                >
                                    <LinearGradient
                                        start={vec(0, 0)}
                                        end={vec(0, chartBounds.bottom)}
                                        colors={["#10b98133", "transparent"]}
                                    />
                                </Area>
                                <Line
                                    points={points.Free}
                                    color="#10b981"
                                    strokeWidth={2}
                                    animate={{ type: "timing", duration: 500 }}
                                />

                                {/* Debts Line */}
                                <Area
                                    points={points.Debts}
                                    y0={chartBounds.bottom}
                                    animate={{ type: "timing", duration: 500 }}
                                >
                                    <LinearGradient
                                        start={vec(0, 0)}
                                        end={vec(0, chartBounds.bottom)}
                                        colors={["#f43f5e33", "transparent"]}
                                    />
                                </Area>
                                <Line
                                    points={points.Debts}
                                    color="#f43f5e"
                                    strokeWidth={2}
                                    animate={{ type: "timing", duration: 500 }}
                                />

                                {/* Subscriptions Line */}
                                <Area
                                    points={points.Subscriptions}
                                    y0={chartBounds.bottom}
                                    animate={{ type: "timing", duration: 500 }}
                                >
                                    <LinearGradient
                                        start={vec(0, 0)}
                                        end={vec(0, chartBounds.bottom)}
                                        colors={["#fef3c7", "transparent"]}
                                    />
                                </Area>
                                <Line
                                    points={points.Subscriptions}
                                    color="#f59e0b"
                                    strokeWidth={2}
                                    animate={{ type: "timing", duration: 500 }}
                                />

                                {isActive && (
                                    <>
                                        <Circle cx={state.x.position} cy={state.y.Free.position} r={6} color="#10b981" />
                                        <Circle cx={state.x.position} cy={state.y.Debts.position} r={6} color="#f43f5e" />
                                        <Circle cx={state.x.position} cy={state.y.Subscriptions.position} r={6} color="#f59e0b" />
                                    </>
                                )}
                            </>
                        )}
                    </CartesianChart>

                    {isActive ? (
                        <View className="absolute top-0 right-4 p-2 bg-[#222222] rounded-lg border border-zinc-800 shadow-xl opacity-90">
                            <Text className="text-white text-xs font-bold mb-1">{state.x.value.value}</Text>
                            <View className="flex-row items-center gap-2 mb-0.5">
                                <View className="w-2 h-2 rounded-full bg-emerald-500" />
                                <Text className="text-emerald-400 text-[10px] w-20">Libre</Text>
                                <Text className="text-emerald-400 font-bold text-xs">{state.y.Free.value.value}</Text>
                            </View>
                            <View className="flex-row items-center gap-2 mb-0.5">
                                <View className="w-2 h-2 rounded-full bg-rose-500" />
                                <Text className="text-rose-400 text-[10px] w-20">Deudas</Text>
                                <Text className="text-rose-400 font-bold text-xs">{state.y.Debts.value.value}</Text>
                            </View>
                            <View className="flex-row items-center gap-2">
                                <View className="w-2 h-2 rounded-full bg-amber-500" />
                                <Text className="text-amber-400 text-[10px] w-20">Suscripciones</Text>
                                <Text className="text-amber-400 font-bold text-xs">{state.y.Subscriptions.value.value}</Text>
                            </View>
                        </View>
                    ) : null}
                </View>
            </ScrollView>
        </View>
    );
}
