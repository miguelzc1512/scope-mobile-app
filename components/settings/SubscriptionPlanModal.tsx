import * as React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { Modal } from '../ui/Modal';
import { Check, Crown, Zap, ShieldCheck, Trophy } from 'lucide-react-native';
import { useAppStore } from '../../store/appStore';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';
import { SubscriptionService } from '../../services/purchases/SubscriptionService';
import { PurchasesPackage } from 'react-native-purchases';
import { Alert, ActivityIndicator, Linking } from 'react-native';

interface SubscriptionPlanModalProps {
    isOpen: boolean;
    onClose: () => void;
    onFullyClosed?: () => void;
}

const PLANS = [
    {
        id: 'Pro',
        name: 'Pro',
        monthlyPrice: '4.99',
        yearlyPrice: '49.99',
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
        monthlyPrice: '11.99',
        yearlyPrice: '119.99',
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
    const { currentPlan, refreshSubscription } = useAppStore();
    const [selectedTab, setSelectedTab] = React.useState<'Pro' | 'Elite'>(
        currentPlan === 'Elite' ? 'Elite' : 'Pro'
    );
    const [billingCycle, setBillingCycle] = React.useState<'monthly' | 'yearly'>('monthly');
    const [packages, setPackages] = React.useState<PurchasesPackage[]>([]);
    const [isLoading, setIsLoading] = React.useState(false);
    const [isPurchasing, setIsPurchasing] = React.useState(false);

    React.useEffect(() => {
        const fetchOfferings = async () => {
            setIsLoading(true);
            const offering = await SubscriptionService.getOfferings();
            console.log('DEBUG: Current Offering:', offering);
            if (offering) {
                console.log('DEBUG: Available Packages:', offering.availablePackages.map(p => p.identifier));
                setPackages(offering.availablePackages);
            } else {
                console.warn('DEBUG: No offerings found. Check your RevenueCat dashboard Offering configuration.');
            }
            setIsLoading(false);
        };

        if (isOpen) {
            fetchOfferings();
        }
    }, [isOpen]);

    const activePlanData = PLANS.find(p => p.id === selectedTab) || PLANS[0];

    const handlePurchase = async () => {
        console.log('DEBUG: Attempting to find package for tab:', selectedTab, 'cycle:', billingCycle);
        console.log('DEBUG: Available packages to search:', packages.map(p => ({ pkg: p.identifier, prod: p.product.identifier })));
        
        // Match by PRODUCT identifier and billing cycle
        // E.g. scope_pro_monthly or scope_pro_annual
        const pkg = packages.find(p => {
            const prodId = p.product.identifier.toLowerCase();
            return prodId.includes(selectedTab.toLowerCase()) && prodId.includes(billingCycle === 'monthly' ? 'monthly' : 'annual');
        });

        if (!pkg) {
            console.error('DEBUG: Package not found for search:', selectedTab, billingCycle);
            Alert.alert('Error', `El plan ${selectedTab} (${billingCycle === 'monthly' ? 'Mensual' : 'Anual'}) no está disponible.`);
            return;
        }

        try {
            setIsPurchasing(true);
            const customerInfo = await SubscriptionService.purchasePackage(pkg);
            if (customerInfo) {
                await refreshSubscription(customerInfo);
                Alert.alert('¡Éxito!', 'Tu suscripción ha sido activada correctamente.');
                onClose();
            }
        } catch (error: any) {
            if (error.userCancelled) return;
            Alert.alert('Error de Compra', 'No se pudo completar la transacción.');
        } finally {
            setIsPurchasing(false);
        }
    };

    const handleRestore = async () => {
        try {
            setIsPurchasing(true);
            console.log('DEBUG: Starting restorePurchases flow');
            const customerInfo = await SubscriptionService.restorePurchases();
            
            if (customerInfo) {
                // Pass customerInfo to refreshSubscription to sync with store and Firestore
                await refreshSubscription(customerInfo);
                
                const activeEntitlements = customerInfo.entitlements.active;
                const hasActiveEntitlements = Object.keys(activeEntitlements).length > 0;

                if (hasActiveEntitlements) {
                    Alert.alert(
                        '¡Suscripción Restaurada!', 
                        'Tus compras han sido vinculadas a esta cuenta y tus beneficios han sido reactivados correctamente.'
                    );
                    onClose();
                } else {
                    Alert.alert(
                        'Sin suscripciones activas', 
                        'No se encontraron compras vigentes en este dispositivo para restaurar.'
                    );
                }
            } else {
                Alert.alert('Error', 'No pudimos obtener información de tus compras.');
            }
        } catch (error: any) {
            console.error('DEBUG: Restore error:', error);
            Alert.alert('Error al restaurar', 'Hubo un problema al intentar recuperar tus compras. Por favor, inténtalo de nuevo.');
        } finally {
            setIsPurchasing(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} onFullyClosed={onFullyClosed} title="">
            <View className="items-center px-4 pt-4 pb-8">
                {/* Header Icon */}
                <View className="w-12 h-12 bg-indigo-600 rounded-2xl items-center justify-center mb-6 shadow-xl shadow-indigo-500/50">
                    <Crown size={28} color="white" fill="white" />
                </View>

                {/* Title & Subtitle */}
                <Text style={{ color: colors.textPrimary }} className="text-3xl font-black mb-2 text-center">Obtén Scope Premium</Text>
                <Text style={{ color: colors.textSecondary }} className="text-base text-center mb-6 px-4">
                    Sigue planeando con acceso ampliado
                </Text>

                {/* Billing Cycle Toggle */}
                <View style={{ backgroundColor: isDark ? '#27272a' : '#f4f4f5' }} className="flex-row p-1 rounded-full mb-6 w-56 self-center border border-zinc-200 dark:border-zinc-800">
                    <TouchableOpacity
                        onPress={() => setBillingCycle('monthly')}
                        className={cn(
                            "flex-1 py-1.5 rounded-full items-center justify-center",
                            billingCycle === 'monthly' ? (isDark ? "bg-white" : "bg-black") : ""
                        )}
                    >
                        <Text className={cn(
                            "font-bold text-[10px]",
                            billingCycle === 'monthly' ? (isDark ? "text-black" : "text-white") : (isDark ? "text-zinc-500" : "text-zinc-400")
                        )}>
                            MENSUAL
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => setBillingCycle('yearly')}
                        className={cn(
                            "flex-1 py-1.5 rounded-full items-center justify-center",
                            billingCycle === 'yearly' ? (isDark ? "bg-white" : "bg-black") : ""
                        )}
                    >
                        <Text className={cn(
                            "font-bold text-[10px]",
                            billingCycle === 'yearly' ? (isDark ? "text-black" : "text-white") : (isDark ? "text-zinc-500" : "text-zinc-400")
                        )}>
                            ANUAL
                        </Text>
                    </TouchableOpacity>
                </View>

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
                    onPress={handlePurchase}
                    disabled={isPurchasing || currentPlan === selectedTab}
                    style={{ backgroundColor: isDark ? '#FFFFFF' : '#000000', opacity: (isPurchasing || currentPlan === selectedTab) ? 0.7 : 1 }}
                    className="w-full h-16 rounded-full items-center justify-center mb-4 shadow-lg shadow-black/10"
                >
                    <View className="flex-row items-center gap-3">
                        {isPurchasing ? (
                            <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} />
                        ) : (
                            <>
                                <Trophy size={20} color={isDark ? '#000000' : '#FFFFFF'} />
                                <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-black text-lg">
                                    {currentPlan === selectedTab ? 'Plan Actual' : `Mejorar el plan por $${billingCycle === 'monthly' ? activePlanData.monthlyPrice : activePlanData.yearlyPrice}`}
                                </Text>
                            </>
                        )}
                    </View>
                </TouchableOpacity>

                {/* Restore Link */}
                <TouchableOpacity onPress={handleRestore} disabled={isPurchasing} className="py-2 mb-2">
                    <Text style={{ color: colors.textMuted }} className="text-xs font-bold uppercase tracking-widest">
                        Restaurar Compras
                    </Text>
                </TouchableOpacity>

                <View className="flex-row items-center justify-center gap-6 mb-3">
                    <TouchableOpacity onPress={() => Linking.openURL('https://scope-finance.com/terms')} className="py-1">
                        <Text style={{ color: colors.textMuted }} className="text-[10px] underline">Términos de Uso</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => Linking.openURL('https://scope-finance.com/privacy')} className="py-1">
                        <Text style={{ color: colors.textMuted }} className="text-[10px] underline">Política de Privacidad</Text>
                    </TouchableOpacity>
                </View>

                <Text style={{ color: colors.textMuted }} className="text-[11px] text-center px-8 leading-4">
                    Renovaciones automáticas mensuales. Cancela en cualquier momento.
                </Text>
            </View>
        </Modal>
    );
}
