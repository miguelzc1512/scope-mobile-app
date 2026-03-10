import * as React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { Modal } from '../ui/Modal';
import { Check, Crown, Zap, ShieldCheck, Trophy } from 'lucide-react-native';
import { useAppStore } from '../../store/appStore';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

interface SubscriptionPlanModalProps {
    isOpen: boolean;
    onClose: () => void;
    onFullyClosed?: () => void;
}

const PLANS = [
    {
        id: 'Pro',
        name: 'Pro',
        price: '4.99',
        icon: <Zap size={20} color="#FACC15" />,
        color: 'text-yellow-400',
        features: [
            { label: 'Deudas', free: '5', premium: '15' },
            { label: 'Suscripciones', free: '3', premium: '5' },
            { label: 'Ingresos', free: '1', premium: '3' },
            { label: 'Tarjetas', free: '1', premium: '3' },
            { label: 'Buckets', free: '1', premium: '5' },
            { label: 'Calendario', free: '1m', premium: '6m' },
            { label: 'Estrategia', free: 'Nieve', premium: 'Ambas' },
            { label: 'Proyección', free: '6m', premium: '12m' },
            { label: 'Simulador', free: '❌', premium: '✅' }
        ]
    },
    {
        id: 'Elite',
        name: 'Elite',
        price: '11.99',
        icon: <Crown size={20} color="#A855F7" />,
        color: 'text-purple-400',
        features: [
            { label: 'Deudas', free: '5', premium: '∞' },
            { label: 'Suscripciones', free: '3', premium: '∞' },
            { label: 'Ingresos', free: '1', premium: '∞' },
            { label: 'Tarjetas', free: '1', premium: '∞' },
            { label: 'Buckets', free: '1', premium: '∞' },
            { label: 'Calendario', free: '1m', premium: '12m' },
            { label: 'Proyección', free: '6m', premium: '24m' },
            { label: 'Soporte', free: '❌', premium: '24/7' }
        ]
    }
];

export function SubscriptionPlanModal({ isOpen, onClose, onFullyClosed }: SubscriptionPlanModalProps) {
    const { colors, isDark } = useTheme();
    const { currentPlan, setCurrentPlan } = useAppStore();
    const [selectedTab, setSelectedTab] = React.useState<'Pro' | 'Elite'>(
        currentPlan === 'Elite' ? 'Elite' : 'Pro'
    );

    const activePlanData = PLANS.find(p => p.id === selectedTab) || PLANS[0];

    return (
        <Modal isOpen={isOpen} onClose={onClose} onFullyClosed={onFullyClosed} title="">
            <View className="items-center px-4 pt-4 pb-8">
                {/* Header Icon */}
                <View className="w-12 h-12 bg-indigo-600 rounded-2xl items-center justify-center mb-6 shadow-xl shadow-indigo-500/50">
                    <Crown size={28} color="white" fill="white" />
                </View>

                {/* Title & Subtitle */}
                <Text style={{ color: colors.textPrimary }} className="text-3xl font-black mb-2 text-center">Obtén Scope Premium</Text>
                <Text style={{ color: colors.textSecondary }} className="text-base text-center mb-8 px-4">
                    Sigue planeando con acceso ampliado
                </Text>

                {/* Tab Selector */}
                <View style={{ backgroundColor: colors.surfaceHover }} className="flex-row p-1.5 rounded-full mb-8 w-full">
                    {PLANS.map((plan) => (
                        <TouchableOpacity
                            key={plan.id}
                            onPress={() => setSelectedTab(plan.id as any)}
                            className={cn(
                                "flex-1 py-2.5 rounded-full items-center justify-center flex-row gap-2",
                                selectedTab === plan.id ? (isDark ? "bg-white" : "bg-black") : ""
                            )}
                        >
                            {selectedTab === plan.id && plan.icon}
                            <Text className={cn(
                                "font-bold text-sm",
                                selectedTab === plan.id ? (isDark ? "text-black" : "text-white") : (isDark ? "text-zinc-500" : "text-zinc-400")
                            )}>
                                {plan.name}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Features Table */}
                <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="rounded-[32px] p-6 w-full border mb-10">
                    {/* Table Header */}
                    <View className="flex-row items-center mb-6 px-1">
                        <Text style={{ color: colors.textSecondary }} className="flex-1 font-bold uppercase tracking-widest text-[10px]">Características</Text>
                        <View className="w-16 items-center">
                            <Text style={{ color: colors.textMuted }} className="font-bold text-[10px] uppercase">Free</Text>
                        </View>
                        <View className="w-16 items-center">
                            <Text className={cn("font-bold text-[10px] uppercase", activePlanData.color)}>{activePlanData.name}</Text>
                        </View>
                    </View>

                    {/* Table Body */}
                    <ScrollView showsVerticalScrollIndicator={false} className="max-h-[350px]">
                        {activePlanData.features.map((feature, index) => (
                            <View key={index} style={{ borderBottomColor: colors.border }} className="flex-row items-center py-4 border-b px-1">
                                <Text style={{ color: colors.textPrimary }} className="text-[13px] font-medium flex-1" numberOfLines={1}>{feature.label}</Text>

                                {/* Free Column */}
                                <View className="w-16 items-center">
                                    <Text style={{ color: colors.textSecondary }} className="text-[11px] font-bold">{feature.free}</Text>
                                </View>

                                {/* Premium Column */}
                                <View className="w-16 items-center">
                                    {feature.premium === '✅' ? (
                                        <Check size={16} color="#A855F7" strokeWidth={3} />
                                    ) : (
                                        <Text className={cn("text-[11px] font-bold", activePlanData.color)}>{feature.premium}</Text>
                                    )}
                                </View>
                            </View>
                        ))}
                    </ScrollView>
                </View>

                {/* CTA Button */}
                <TouchableOpacity
                    onPress={() => {
                        setCurrentPlan(selectedTab as any);
                        onClose();
                    }}
                    style={{ backgroundColor: isDark ? '#FFFFFF' : '#000000' }}
                    className="w-full h-16 rounded-full items-center justify-center mb-4 shadow-lg shadow-black/10"
                >
                    <View className="flex-row items-center gap-3">
                        <Trophy size={20} color={isDark ? '#000000' : '#FFFFFF'} />
                        <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-black text-lg">
                            {currentPlan === selectedTab ? 'Plan Actual' : `Mejorar el plan por $${activePlanData.price}`}
                        </Text>
                    </View>
                </TouchableOpacity>

                <Text style={{ color: colors.textMuted }} className="text-[11px] text-center px-8 leading-4">
                    Renovaciones automáticas mensuales. Cancela en cualquier momento.
                </Text>
            </View>
        </Modal>
    );
}
