import React, { useState } from 'react';
import { View, Text, ScrollView, Platform, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Plus, Eye, EyeOff, TrendingUp, PieChart, ChevronRight, Calculator, Trophy, Flame, Info } from 'lucide-react-native';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { LiquidGlass } from '../../components/ui/LiquidGlass';

export default function PlannerScreen() {
    const { isGhostMode, toggleGhostMode } = useAppStore();
    const insets = useSafeAreaInsets();
    const [activeTab, setActiveTab] = useState<'strategy' | 'buckets'>('strategy');

    return (
        <View className="flex-1 bg-black">
            {/* Standard LiquidGlass Header */}
            <View
                style={{ paddingTop: Platform.OS === 'android' ? 32 : insets.top }}
                className="absolute top-0 left-0 right-0 z-10 flex-row items-center justify-between px-4 pb-4"
            >
                <LiquidGlass
                    intensity={100}
                    tint="systemThinMaterialDark"
                    borderRadius={32}
                    className="flex-row items-center px-8 h-[64px]"
                >
                    <View className="justify-center">
                        <Text className="text-2xl font-extrabold text-[#E0E0E0] tracking-tight leading-7">Planner</Text>

                    </View>
                </LiquidGlass>

                <LiquidGlass
                    intensity={100}
                    tint="systemThinMaterialDark"
                    borderRadius={32}
                    className="flex-row items-center gap-6 rounded-full px-6 h-[64px]"
                >
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-white/5 items-center justify-center"
                        onPress={() => toggleGhostMode()}
                    >
                        {isGhostMode ? <EyeOff color="#E0E0E0" size={20} /> : <Eye color="#E0E0E0" size={20} />}
                    </TouchableOpacity>
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-white/5 items-center justify-center"
                    >
                        <Plus color="#E0E0E0" size={20} />
                    </TouchableOpacity>
                </LiquidGlass>
            </View>

            <ScrollView
                className="flex-1 px-4"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingTop: insets.top + 100, paddingBottom: 100 }}
            >
                <View className="flex-row mb-6 gap-2">
                    <TouchableOpacity
                        onPress={() => setActiveTab('strategy')}
                        className={`flex-1 py-3 items-center rounded-2xl border ${activeTab === 'strategy' ? 'bg-[#E0E0E0] border-[#E0E0E0]' : 'bg-[#1A1A1A] border-[#333333]'}`}
                    >
                        <Text className={`font-bold ${activeTab === 'strategy' ? 'text-black' : 'text-gray-500'}`}>Estrategia</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => setActiveTab('buckets')}
                        className={`flex-1 py-3 items-center rounded-2xl border ${activeTab === 'buckets' ? 'bg-[#E0E0E0] border-[#E0E0E0]' : 'bg-[#1A1A1A] border-[#333333]'}`}
                    >
                        <Text className={`font-bold ${activeTab === 'buckets' ? 'text-black' : 'text-gray-500'}`}>Buckets</Text>
                    </TouchableOpacity>
                </View>

                {activeTab === 'strategy' ? (
                    <View className="pb-20">
                        {/* Strategy Toggles */}
                        <View className="flex-row bg-[#1A1A1A] p-1.5 rounded-2xl mb-6 border border-[#333333]">
                            <TouchableOpacity className="flex-1 bg-zinc-800 py-2 items-center rounded-xl flex-row justify-center gap-2">
                                <Trophy size={16} color="#E0E0E0" />
                                <Text className="text-white font-bold text-xs uppercase">Bola de Nieve</Text>
                            </TouchableOpacity>
                            <TouchableOpacity className="flex-1 py-2 items-center rounded-xl flex-row justify-center gap-2">
                                <Flame size={16} color="#666" />
                                <Text className="text-gray-500 font-bold text-xs uppercase">Avalancha</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Debt List ordered by strategy */}
                        <Text className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4 ml-2">Orden de Pago Recomendado</Text>

                        {[
                            { name: 'Xbox Series X', amount: 13200, interest: '0%', badge: 'Recomendado' },
                            { name: 'MacBook Pro M3', amount: 54000, interest: '0%', badge: null },
                        ].map((debt, i) => (
                            <Card key={i} className="bg-[#1A1A1A] border-0 mb-3">
                                <CardContent className="p-4 flex-row items-center justify-between">
                                    <View className="flex-row items-center flex-1">
                                        <View className="w-10 h-10 rounded-full bg-zinc-800 items-center justify-center mr-3">
                                            <Text className="text-white font-bold">{i + 1}</Text>
                                        </View>
                                        <View>
                                            <View className="flex-row items-center">
                                                <Text className="text-white font-bold">{debt.name}</Text>
                                                {debt.badge && (
                                                    <View className="ml-2 bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
                                                        <Text className="text-emerald-500 text-[8px] font-bold uppercase">{debt.badge}</Text>
                                                    </View>
                                                )}
                                            </View>
                                            <Text className="text-gray-500 text-xs mt-0.5">Pendiente: {formatCurrency(debt.amount)}</Text>
                                        </View>
                                    </View>
                                    <ChevronRight size={18} color="#333" />
                                </CardContent>
                            </Card>
                        ))}

                        {/* Simulator Block */}
                        <Card className="bg-emerald-900/10 border border-emerald-900/30 mt-4">
                            <CardContent className="p-6">
                                <View className="flex-row items-start gap-4">
                                    <View className="bg-emerald-500/20 p-3 rounded-2xl">
                                        <Calculator color="#34d399" size={24} />
                                    </View>
                                    <View className="flex-1">
                                        <Text className="text-emerald-400 font-bold mb-1">Simulador de Pago Extra</Text>
                                        <Text className="text-emerald-500/70 text-xs leading-4">
                                            Si pagas <Text className="font-bold text-emerald-400">$1,500</Text> extra cada mes, saldrás de deudas <Text className="font-bold text-emerald-400">4 meses</Text> antes.
                                        </Text>
                                    </View>
                                </View>
                            </CardContent>
                        </Card>
                    </View>
                ) : (
                    <View className="pb-20">
                        {/* Buckets Distribution */}
                        <View className="mb-8 items-center pt-4">
                            <View className="h-4 w-full bg-[#1A1A1A] rounded-full overflow-hidden flex-row border border-[#333333]">
                                <View style={{ width: '40%' }} className="bg-blue-500 h-full" />
                                <View style={{ width: '30%' }} className="bg-purple-500 h-full" />
                                <View style={{ width: '20%' }} className="bg-emerald-500 h-full" />
                                <View style={{ width: '10%' }} className="bg-amber-500 h-full" />
                            </View>
                            <Text className="text-gray-500 text-[10px] uppercase font-bold tracking-widest mt-3">Distribución de Libre Gasto</Text>
                        </View>

                        {/* Buckets List */}
                        {[
                            { name: 'Fondo de Emergencia', pct: 40, color: 'text-blue-500', amount: 8000 },
                            { name: 'Viajes', pct: 30, color: 'text-purple-500', amount: 6000 },
                            { name: 'Inversión', pct: 20, color: 'text-emerald-500', amount: 4000 },
                            { name: 'Gaming', pct: 10, color: 'text-amber-500', amount: 2000 },
                        ].map((bucket, i) => (
                            <View key={i} className="mb-6">
                                <View className="flex-row justify-between items-end mb-3">
                                    <View>
                                        <Text className="text-white font-bold">{bucket.name}</Text>
                                        <Text className={`${bucket.color} text-xs font-bold`}>{bucket.pct}%</Text>
                                    </View>
                                    <Text className="text-[#E0E0E0] font-bold">{formatCurrency(bucket.amount)}</Text>
                                </View>
                                <View className="h-2 bg-[#1A1A1A] rounded-full overflow-hidden">
                                    <View style={{ width: `${bucket.pct}%` }} className={`h-full ${bucket.color.replace('text-', 'bg-')}`} />
                                </View>
                            </View>
                        ))}

                        {/* Projection Alert */}
                        <View className="bg-blue-500/10 p-4 rounded-2xl border border-blue-500/20 flex-row items-start">
                            <Info size={18} color="#3B82F6" style={{ marginRight: 12, marginTop: 2 }} />
                            <Text className="text-blue-400 text-xs flex-1 leading-4">
                                En <Text className="font-bold">12 meses</Text> habrás acumulado un total de <Text className="font-bold text-white">{formatCurrency(240000)}</Text> repartidos en tus buckets actuales.
                            </Text>
                        </View>
                    </View>
                )}
            </ScrollView>
        </View>
    );
}
