import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Dimensions, KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView } from 'react-native';
import { MotiView, AnimatePresence } from 'moti';
import { useTheme } from '../context/ThemeContext';
import { useAppStore } from '../store/appStore';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, Check, User, Search, Target, Zap, Crown, Trophy, ShieldCheck } from 'lucide-react-native';
import { SubscriptionService } from '../services/purchases/SubscriptionService';
import { PurchasesPackage } from 'react-native-purchases';
import { Alert } from 'react-native';


const { width: SCREEN_WIDTH } = Dimensions.get('window');

const PLANS = [
    {
        id: 'Pro',
        name: 'Pro',
        price: '4.99',
        icon: <Zap size={20} color="#FACC15" />,
        color: '#FACC15',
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
        color: '#A855F7',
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

const SOURCES = [
    'Social Media (Instagram, TikTok)',
    'Friend or Family',
    'App Store Search',
    'Online Advertisement',
    'Influencer/YouTube',
    'AI Recommendation (ChatGPT, Gemini, etc.)',
    'Other'
];

const PURPOSES = [
    'Manage Personal Finances',
    'Track Group Expenses with Friends',
    'Debt Management',
    'Budgeting with Buckets',
    'Investment/Savings Goals',
    'Other'
];

export default function OnboardingScreen() {
    const { colors, isDark } = useTheme();
    const {
        completeOnboarding,
        markOnboardingComplete,
        setCurrentPlan,
        refreshSubscription,
        isWelcomeOverlayVisible,
        setWelcomeOverlayVisible,
        setGuideStep,
        hasSeenTutorial
    } = useAppStore();
    const user = useAppStore(state => state.user);
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [packages, setPackages] = useState<PurchasesPackage[]>([]);

    // Form State
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [source, setSource] = useState('');
    const [otherSource, setOtherSource] = useState('');
    const [purpose, setPurpose] = useState('');
    const [selectedPlan, setSelectedPlan] = useState<'Gratis' | 'Pro' | 'Elite'>('Pro');
    const [selectedTab, setSelectedTab] = useState<'Pro' | 'Elite'>('Pro');
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
    const [isPurchasing, setIsPurchasing] = useState(false);

    React.useEffect(() => {
        const fetchOfferings = async () => {
            const offering = await SubscriptionService.getOfferings();
            if (offering) {
                setPackages(offering.availablePackages);
            }
        };

        if (step === 4) {
            fetchOfferings();
        }
    }, [step]);

    const handleNext = () => {
        if (step === 1 && (!firstName || !lastName)) return;
        if (step === 2 && (!source || (source === 'Other' && !otherSource))) return;
        if (step === 3 && !purpose) return;

        if (step < 4) {
            setStep(step + 1);
        } else {
            // If on step 4, the main action (Continue) triggers the purchase of the currently selected plan
            // selectedPlan defaults to 'Pro' and is updated via tabs.
            if (selectedPlan !== 'Gratis') {
                handlePurchase(selectedPlan);
            } else {
                // Fallback, though typically "Continue for Free" is handled separately
                handleSubmit('Gratis');
            }
        }
    };

    const handlePurchase = async (planToPurchase: 'Pro' | 'Elite') => {
        // Find correct package matching the plan name and cycle
        const pkg = packages.find(p => {
            const prodId = p.product.identifier.toLowerCase();
            return prodId.includes(planToPurchase.toLowerCase()) && 
                   prodId.includes(billingCycle === 'monthly' ? 'monthly' : 'annual');
        });

        if (!pkg) {
            Alert.alert('Error', `El plan ${planToPurchase} no está disponible en este momento.`);
            return;
        }

        setIsPurchasing(true);
        try {
            const customerInfo = await SubscriptionService.purchasePackage(pkg);
            if (customerInfo) {
                await handleSubmit(planToPurchase, customerInfo);
            }
        } catch (error: any) {
            if (!error.userCancelled) {
                Alert.alert('Error', 'Hubo un problema con la compra. Por favor intenta de nuevo.');
            }
        } finally {
            setIsPurchasing(false);
        }
    };

    const handleSubmit = async (planOverride?: 'Gratis' | 'Pro' | 'Elite', customerInfo?: any) => {
        if (!purpose) return;
        setLoading(true);
        try {
            // PREEMPTIVE: Show welcome screen before starting any async writes (Plan or Onboarding)
            // This prevents the flicker where syncData triggers unmounting before 
            // setWelcomeOverlayVisible(true) is called.
            setWelcomeOverlayVisible(true);

            const finalPlan = planOverride || selectedPlan;
            
            // If we have customerInfo, sync it immediately
            if (customerInfo) {
                await refreshSubscription(customerInfo);
            } else {
                await setCurrentPlan(finalPlan);
            }

            await completeOnboarding({
                firstName,
                lastName,
                source: source === 'Other' ? `Other: ${otherSource}` : source,
                purpose
            });
        } catch (error) {
            console.error("Error completing onboarding:", error);
            // Revert if it fails (not ideal user experience but safer)
            setWelcomeOverlayVisible(false);
        } finally {
            setLoading(false);
        }
    };

    const handleOnboardingFinalize = (fName: string, lName: string) => {
        if (!hasSeenTutorial) {
            setGuideStep('settings');
        }
        setWelcomeOverlayVisible(false);
        markOnboardingComplete(fName, lName);
    };



    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <MotiView
                        from={{ opacity: 0, translateX: 50 }}
                        animate={{ opacity: 1, translateX: 0 }}
                        exit={{ opacity: 0, translateX: -50 }}
                        className="w-full px-8"
                    >
                        <View className="items-center mb-8">
                            <View style={{ backgroundColor: isDark ? '#262626' : '#f4f4f5' }} className="w-16 h-16 rounded-full items-center justify-center mb-4">
                                <User color={colors.textPrimary} size={32} />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="text-3xl font-black text-center mb-2">Welcome to Scope</Text>
                            <Text style={{ color: colors.textMuted }} className="text-center text-base">Let's start with your name.</Text>
                        </View>

                        <View className="space-y-4">
                            <View>
                                <Text style={{ color: colors.textMuted }} className="text-xs font-bold uppercase mb-2 ml-1">First Name</Text>
                                <TextInput
                                    value={firstName}
                                    onChangeText={setFirstName}
                                    placeholder="Enter your first name"
                                    placeholderTextColor="#71717a"
                                    style={{
                                        backgroundColor: isDark ? '#262626' : '#f4f4f5',
                                        color: colors.textPrimary,
                                        paddingTop: 0,
                                        paddingBottom: 8,
                                        textAlignVertical: 'center'
                                    }}
                                    className="h-16 px-4 rounded-2xl text-base"
                                />
                            </View>
                            <View className="mt-4">
                                <Text style={{ color: colors.textMuted }} className="text-xs font-bold uppercase mb-2 ml-1">Last Name</Text>
                                <TextInput
                                    value={lastName}
                                    onChangeText={setLastName}
                                    placeholder="Enter your last name"
                                    placeholderTextColor="#71717a"
                                    style={{
                                        backgroundColor: isDark ? '#262626' : '#f4f4f5',
                                        color: colors.textPrimary,
                                        paddingTop: 0,
                                        paddingBottom: 8,
                                        textAlignVertical: 'center'
                                    }}
                                    className="h-16 px-4 rounded-2xl text-base"
                                />
                            </View>
                        </View>
                    </MotiView>
                );
            case 2:
                return (
                    <MotiView
                        from={{ opacity: 0, translateX: 50 }}
                        animate={{ opacity: 1, translateX: 0 }}
                        exit={{ opacity: 0, translateX: -50 }}
                        className="w-full px-6"
                    >
                        <View className="items-center mb-6">
                            <View style={{ backgroundColor: isDark ? '#262626' : '#f4f4f5' }} className="w-16 h-16 rounded-full items-center justify-center mb-4">
                                <Search color={colors.textPrimary} size={32} />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="text-2xl font-black text-center mb-2">How did you find us?</Text>
                            <Text style={{ color: colors.textMuted }} className="text-center text-sm px-4">Help us grow by telling us where you heard about Scope.</Text>
                        </View>

                        <View className="flex-row flex-wrap justify-between">
                            {SOURCES.map((item) => (
                                <TouchableOpacity
                                    key={item}
                                    onPress={() => setSource(item)}
                                    style={{
                                        backgroundColor: source === item ? (isDark ? '#ffffff' : '#000000') : (isDark ? '#262626' : '#f4f4f5'),
                                        width: '100%',
                                        marginBottom: 10
                                    }}
                                    className="p-4 rounded-2xl border border-transparent"
                                >
                                    <View className="flex-row items-center justify-between">
                                        <Text
                                            style={{ color: source === item ? (isDark ? '#000000' : '#ffffff') : colors.textPrimary }}
                                            className="font-medium text-sm flex-1"
                                        >
                                            {item}
                                        </Text>
                                        {source === item && <Check size={16} color={isDark ? '#000000' : '#ffffff'} />}
                                    </View>
                                </TouchableOpacity>
                            ))}

                            <AnimatePresence>
                                {source === 'Other' && (
                                    <MotiView
                                        from={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="w-full mt-2"
                                    >
                                        <Text style={{ color: colors.textMuted }} className="text-xs font-bold uppercase mb-2 ml-1">Please specify</Text>
                                        <TextInput
                                            value={otherSource}
                                            onChangeText={setOtherSource}
                                            placeholder="Where did you hear about us?"
                                            placeholderTextColor="#71717a"
                                            style={{
                                                backgroundColor: isDark ? '#262626' : '#f4f4f5',
                                                color: colors.textPrimary,
                                                paddingTop: 0,
                                                paddingBottom: 8,
                                                textAlignVertical: 'center'
                                            }}
                                            className="h-16 px-4 rounded-2xl text-base"
                                        />
                                    </MotiView>
                                )}
                            </AnimatePresence>
                        </View>
                    </MotiView>
                );
            case 3:
                return (
                    <MotiView
                        from={{ opacity: 0, translateX: 50 }}
                        animate={{ opacity: 1, translateX: 0 }}
                        exit={{ opacity: 0, translateX: -50 }}
                        className="w-full px-6"
                    >
                        <View className="items-center mb-6">
                            <View style={{ backgroundColor: isDark ? '#262626' : '#f4f4f5' }} className="w-16 h-16 rounded-full items-center justify-center mb-4">
                                <Target color={colors.textPrimary} size={32} />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="text-2xl font-black text-center mb-2">What is your goal?</Text>
                            <Text style={{ color: colors.textMuted }} className="text-center text-sm px-4">We'll tailor your experience based on your objective.</Text>
                        </View>

                        <View className="flex-row flex-wrap justify-between">
                            {PURPOSES.map((item) => (
                                <TouchableOpacity
                                    key={item}
                                    onPress={() => setPurpose(item)}
                                    style={{
                                        backgroundColor: purpose === item ? (isDark ? '#ffffff' : '#000000') : (isDark ? '#262626' : '#f4f4f5'),
                                        width: '100%',
                                        marginBottom: 10
                                    }}
                                    className="p-4 rounded-2xl"
                                >
                                    <View className="flex-row items-center justify-between">
                                        <Text
                                            style={{ color: purpose === item ? (isDark ? '#000000' : '#ffffff') : colors.textPrimary }}
                                            className="font-medium text-sm flex-1"
                                        >
                                            {item}
                                        </Text>
                                        {purpose === item && <Check size={16} color={isDark ? '#000000' : '#ffffff'} />}
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </MotiView>
                );
            case 4: {
                const activePlan = PLANS.find(p => p.id === selectedTab) || PLANS[0];
                return (
                    <MotiView
                        from={{ opacity: 0, translateX: 50 }}
                        animate={{ opacity: 1, translateX: 0 }}
                        exit={{ opacity: 0, translateX: -50 }}
                        className="w-full px-5"
                    >
                        {/* Header */}
                        <View className="items-center mb-5">
                            <View className="w-12 h-12 bg-indigo-600 rounded-2xl items-center justify-center mb-3">
                                <Crown size={24} color="white" fill="white" />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="text-2xl font-black text-center mb-1">Obtén Scope Premium</Text>
                            <Text style={{ color: colors.textMuted }} className="text-center text-sm px-4">Sigue planeando con acceso ampliado</Text>
                        </View>

                        {/* Tab Selector */}
                        <View style={{ backgroundColor: colors.surfaceHover }} className="flex-row p-1.5 rounded-full mb-2 w-full">
                            {PLANS.map((plan) => (
                                <TouchableOpacity
                                    key={plan.id}
                                    onPress={() => {
                                        setSelectedTab(plan.id as any);
                                        setSelectedPlan(plan.id as any);
                                    }}
                                    style={{
                                        flex: 1,
                                        paddingVertical: 10,
                                        borderRadius: 100,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexDirection: 'row',
                                        gap: 6,
                                        backgroundColor: selectedTab === plan.id ? (isDark ? '#ffffff' : '#000000') : 'transparent'
                                    }}
                                >
                                    {selectedTab === plan.id && plan.icon}
                                    <Text style={{
                                        fontWeight: 'bold',
                                        fontSize: 14,
                                        color: selectedTab === plan.id ? (isDark ? '#000000' : '#ffffff') : (isDark ? '#71717a' : '#a1a1aa')
                                    }}>
                                        {plan.name}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* Billing Cycle Toggle */}
                        {selectedPlan !== 'Gratis' && (
                            <View className="flex-row items-center justify-center mb-4" style={{ gap: 8 }}>
                                <TouchableOpacity
                                    onPress={() => setBillingCycle('monthly')}
                                    style={{
                                        paddingHorizontal: 18,
                                        paddingVertical: 7,
                                        borderRadius: 100,
                                        backgroundColor: billingCycle === 'monthly'
                                            ? (isDark ? '#ffffff' : '#000000')
                                            : (isDark ? '#262626' : '#f4f4f5')
                                    }}
                                >
                                    <Text style={{
                                        fontSize: 12,
                                        fontWeight: '600',
                                        color: billingCycle === 'monthly'
                                            ? (isDark ? '#000000' : '#ffffff')
                                            : colors.textMuted
                                    }}>Mensual</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={() => setBillingCycle('yearly')}
                                    style={{
                                        paddingHorizontal: 14,
                                        paddingVertical: 7,
                                        borderRadius: 100,
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        gap: 6,
                                        backgroundColor: billingCycle === 'yearly'
                                            ? (isDark ? '#ffffff' : '#000000')
                                            : (isDark ? '#262626' : '#f4f4f5')
                                    }}
                                >
                                    <Text style={{
                                        fontSize: 12,
                                        fontWeight: '600',
                                        color: billingCycle === 'yearly'
                                            ? (isDark ? '#000000' : '#ffffff')
                                            : colors.textMuted
                                    }}>Anual</Text>

                                </TouchableOpacity>
                            </View>
                        )}

                        {/* Features Table */}
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="rounded-[28px] p-5 w-full border">
                            {/* Table Header */}
                            <View className="flex-row items-center mb-4 px-1">
                                <Text style={{ color: colors.textSecondary }} className="flex-1 font-bold uppercase tracking-widest text-[10px]">Características</Text>
                                <View className="w-14 items-center">
                                    <Text style={{ color: colors.textMuted }} className="font-bold text-[10px] uppercase">Free</Text>
                                </View>
                                <View className="w-14 items-center">
                                    <Text style={{ color: activePlan.color }} className="font-bold text-[10px] uppercase">{activePlan.name}</Text>
                                </View>
                            </View>

                            {/* Table Body */}
                            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 280 }}>
                                {activePlan.features.map((feature, index) => (
                                    <View
                                        key={index}
                                        style={{ borderBottomColor: colors.border }}
                                        className="flex-row items-center py-3.5 border-b px-1"
                                    >
                                        <Text style={{ color: colors.textPrimary }} className="text-[13px] font-medium flex-1" numberOfLines={1}>
                                            {feature.label}
                                        </Text>
                                        <View className="w-14 items-center">
                                            <Text style={{ color: colors.textSecondary }} className="text-[11px] font-bold">{feature.free}</Text>
                                        </View>
                                        <View className="w-14 items-center">
                                            {feature.premium === '✅' ? (
                                                <Check size={15} color={activePlan.color} strokeWidth={3} />
                                            ) : (
                                                <Text style={{ color: activePlan.color }} className="text-[11px] font-bold">{feature.premium}</Text>
                                            )}
                                        </View>
                                    </View>
                                ))}
                            </ScrollView>
                        </View>

                        <Text style={{ color: colors.textMuted }} className="text-[11px] text-center mt-3 px-6 leading-4">
                            O continúa gratis. Puedes mejorar tu plan en cualquier momento.
                        </Text>
                    </MotiView>
                );
            }
            default:
                return null;
        }
    };

    return (
        <View style={{ backgroundColor: colors.background }} className="flex-1">
            <LinearGradient
                colors={isDark ? ['#000000', '#1a1a1a'] : ['#ffffff', '#f0f0f0']}
                className="absolute inset-0"
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                className="flex-1 justify-center pt-24"
            >
                <MotiView
                    style={{ flex: 1 }}
                    animate={{ opacity: isWelcomeOverlayVisible ? 0 : 1 }}
                    transition={{ type: 'timing', duration: 400 }}
                >
                    {/* Progress Indicators */}
                    <View className="flex-row justify-center space-x-2 mb-8">
                        {[1, 2, 3, 4].map((s) => (
                            <View
                                key={s}
                                style={{
                                    width: step === s ? 24 : 8,
                                    height: 8,
                                    borderRadius: 4,
                                    backgroundColor: step === s ? (isDark ? '#ffffff' : '#000000') : (isDark ? '#3f3f46' : '#d4d4d8')
                                }}
                            />
                        ))}
                    </View>

                    <AnimatePresence exitBeforeEnter>
                        {renderStep()}
                    </AnimatePresence>

                    <View className="px-8 mt-12 pb-12">
                        {/* Free trial hint — only on step 4 with a paid plan */}
                        {step === 4 && selectedPlan !== 'Gratis' && (() => {
                            const plan = PLANS.find(p => p.id === selectedPlan);
                            const monthlyPrice = parseFloat(plan?.price || '0');
                            const yearlyTotal = (monthlyPrice * 10).toFixed(2);
                            const yearlyPerMonth = (monthlyPrice * 10 / 12).toFixed(2);
                            return (
                                <View className="items-center mb-3">
                                    <Text style={{ color: colors.textMuted }} className="text-xs text-center">
                                        {billingCycle === 'monthly'
                                            ? `1 mes gratis · luego $${monthlyPrice.toFixed(2)}/mes`
                                            : `1 mes gratis · luego $${yearlyTotal}/año ($${yearlyPerMonth}/mes)`
                                        }
                                    </Text>
                                </View>
                            );
                        })()}

                        <TouchableOpacity
                            onPress={handleNext}
                            disabled={loading || isPurchasing || (step === 1 && (!firstName || !lastName)) || (step === 2 && !source) || (step === 3 && !purpose)}
                            style={{
                                backgroundColor: isDark ? '#ffffff' : '#000000',
                                opacity: (loading || isPurchasing || (step === 1 && (!firstName || !lastName)) || (step === 2 && !source) || (step === 3 && !purpose)) ? 0.5 : 1
                            }}
                            className="w-full py-5 rounded-2xl flex-row items-center justify-center shadow-lg"
                        >
                            {loading || isPurchasing ? (
                                <ActivityIndicator color={isDark ? '#000000' : '#ffffff'} />
                            ) : (
                                <>
                                    <Text style={{ color: isDark ? '#000000' : '#ffffff' }} className="font-bold text-lg mr-2">
                                        {step === 4 ? `Upgrade to ${selectedTab}` : 'Continue'}
                                    </Text>
                                    {step < 4 && <ChevronRight size={20} color={isDark ? '#000000' : '#ffffff'} />}
                                    {step === 4 && <Trophy size={20} color={isDark ? '#000000' : '#ffffff'} />}
                                </>
                            )}
                        </TouchableOpacity>

                        {step > 1 && (
                            <TouchableOpacity
                                onPress={() => {
                                    if (step === 4) {
                                        handleSubmit('Gratis');
                                    } else {
                                        setStep(step - 1);
                                    }
                                }}
                                className="mt-6 py-2"
                            >
                                <Text style={{ color: colors.textMuted }} className="text-center font-medium">
                                    {step === 4 ? 'Continue for Free' : 'Back'}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </MotiView>
            </KeyboardAvoidingView>

            {/* Welcome overlay — shown after onboarding data is saved */}
            <AnimatePresence>
                {isWelcomeOverlayVisible && (
                    <MotiView
                        from={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ type: 'timing', duration: 800 }}
                        style={{
                            position: 'absolute',
                            top: 0, left: 0, right: 0, bottom: 0,
                            backgroundColor: isDark ? '#000000' : '#ffffff',
                            alignItems: 'center',
                            justifyContent: 'center',
                            paddingHorizontal: 40
                        }}
                    >
                        <MotiView
                            from={{ opacity: 0, translateY: 10 }}
                            animate={{ opacity: 1, translateY: 0 }}
                            transition={{ type: 'timing', duration: 700, delay: 500 }}
                            style={{ alignItems: 'center' }}
                        >
                            {/* Bilingual greeting */}
                            <Text style={{ color: isDark ? '#71717a' : '#a1a1aa', fontSize: 13, letterSpacing: 4, marginBottom: 8, fontWeight: '600' }}>
                                BIENVENIDO
                            </Text>
                            <Text style={{ color: colors.textPrimary, fontSize: 42, fontWeight: '900', textAlign: 'center', lineHeight: 48, marginBottom: 8 }}>
                                Welcome
                            </Text>
                            <Text style={{ color: colors.textMuted, fontSize: 16, textAlign: 'center', lineHeight: 24, marginTop: 4, marginBottom: 52 }}>
                                {firstName ? `Hey ${firstName}, todo ` : 'Todo '}
                                está listo.
                            </Text>

                            {/* Start button */}
                            <TouchableOpacity
                                onPress={() => {
                                    handleOnboardingFinalize(firstName, lastName);
                                }}
                                style={{
                                    backgroundColor: isDark ? '#ffffff' : '#000000',
                                    borderRadius: 100,
                                    paddingVertical: 18,
                                    paddingHorizontal: 56,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 10
                                }}
                            >
                                <Text style={{ color: isDark ? '#000000' : '#ffffff', fontSize: 17, fontWeight: 'bold' }}>Empezar</Text>
                                <ChevronRight size={20} color={isDark ? '#000000' : '#ffffff'} />
                            </TouchableOpacity>
                        </MotiView>
                    </MotiView>
                )}
            </AnimatePresence>


        </View>
    );
}
