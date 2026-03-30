import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, ScrollView, Platform, TouchableOpacity, LayoutAnimation, Dimensions, StatusBar, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LiquidGlass } from '../../components/ui/LiquidGlass';
import { FinancialFreedomChart } from '../../components/charts/FinancialFreedomChart';
import { CommitmentRing } from '../../components/charts/CommitmentRing';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { CommitmentItem } from '../../components/commitments/CommitmentItem';
import { AddCommitmentModal } from '../../components/commitments/AddCommitmentModal';
import { AddSubscriptionModal } from '../../components/commitments/AddSubscriptionModal';
import { CommitmentDetailModal } from '../../components/commitments/CommitmentDetailModal';
import { AddCardModal } from '../../components/cards/AddCardModal';
import { SimulatorModal } from '../../components/simulator/SimulatorModal';
import { UserSettingsModal } from '../../components/settings/UserSettingsModal';
import { PLAN_LIMITS } from '../../utils/planLimits';
import { PremiumFeatureModal } from '../../components/ui/PremiumFeatureModal';
import { Settings, User, Eye, EyeOff, CreditCard as CreditCardIcon, Repeat, Archive, Wallet, ChevronDown, ChevronUp, Plus, Activity, Lock } from 'lucide-react-native';
import { useAppStore, getTotalIncome } from '../../store/appStore';
import { GuidePulse } from '../../components/ui/GuidePulse';
import { GuideArrow } from '../../components/ui/GuideArrow';
import { CreditCard, Commitment } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/currency';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import * as Haptics from 'expo-haptics';
import { calculateFinancialTotals, isCommitmentActiveInMonth } from '../../utils/financeUtils';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../services/firebase/firebase';
import { ExpenseDetailModal } from '../../components/hub/ExpenseDetailModal';
import { NotificationService } from '../../services/notifications/NotificationService';



export default function DashboardScreen() {
    const { isGhostMode, toggleGhostMode, incomes, commitments, cards, buckets, addCommitment, updateCommitment, deleteCommitment, setUser, user, currentPlan, guideStep, setGuideStep, skipTutorial } = useAppStore();
    const { colors, isDark } = useTheme();
    // const totalIncome = useMemo(() => getTotalIncome(incomes), [incomes]); // Removed in favor of central totals

    const [showAddModal, setShowAddModal] = useState(false);
    const [showAddSubscription, setShowAddSubscription] = useState(false);
    const [showAddCard, setShowAddCard] = useState(false);
    const [showSimulator, setShowSimulator] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [selectedCommitment, setSelectedCommitment] = useState<any>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showExpenseModal, setShowExpenseModal] = useState(false);
    const [selectedHubExpense, setSelectedHubExpense] = useState<any>(null);
    const [selectedGroupId, setSelectedGroupId] = useState<string>('');
    const [expenseModalMembers, setExpenseModalMembers] = useState<{ id: string, name: string }[]>([]);
    const [showBreakdown, setShowBreakdown] = useState(false);
    const [editingCommitment, setEditingCommitment] = useState<Commitment | null>(null);
    const [showPremiumModal, setShowPremiumModal] = useState(false);
    const [premiumFeature, setPremiumFeature] = useState<{ name: string, limit: number }>({ name: '', limit: 0 });
    const [showAllDebts, setShowAllDebts] = useState(false);
    const [showAllSubs, setShowAllSubs] = useState(false);

    // Configurar periodo inicial basado en el plan
    const initialChartPeriod = PLAN_LIMITS[currentPlan]?.timelineMonths || 6;
    const [chartPeriod, setChartPeriod] = useState(initialChartPeriod);

    const now = new Date();
    const totals = useMemo(() =>
        calculateFinancialTotals(commitments, incomes, buckets, now.getMonth(), now.getFullYear()),
        [commitments, incomes, buckets]
    );

    const {
        totalIncome,
        debtTotal,
        subTotal,
        hubTotal,
        bucketsTotal,
        freeToSpend,
        percentage
    } = totals;

    const dummyCommitted = debtTotal + subTotal + bucketsTotal + hubTotal;

    // Schedule monthly balance notification
    useEffect(() => {
        if (freeToSpend > 0) {
            const { notificationPreferences } = useAppStore.getState();
            if (!notificationPreferences.monthlySummary) {
                console.log('[Dashboard] ⏭️ Skipping monthly balance notification per user preference');
                return;
            }

            NotificationService.scheduleLocalNotification(
                "¡Nuevo mes!",
                `Tienes ${formatCurrency(freeToSpend)} libre para gastar este mes.`,
                {
                    day: 1,
                    hour: 9,
                    minute: 0,
                    repeats: true,
                } as any,
                'monthly_balance_check'
            );
        }
    }, [freeToSpend]);

    const currentMonthYear = format(new Date(), "MMMM yyyy", { locale: es });
    const insets = useSafeAreaInsets();

    const handleAddCommitment = (newCommit: Partial<Commitment>) => {
        if (newCommit.id) {
            updateCommitment({ ...newCommit } as Commitment);
        } else {
            addCommitment({ ...newCommit } as Commitment);
        }
        setEditingCommitment(null);
    };
    const handleDeleteCommitment = (id: string) => {
        deleteCommitment(id);
    };

    const handleItemClick = async (commit: Commitment) => {
        if (commit.source === 'hub' && commit.parentExpenseId && commit.groupId) {
            try {
                // Determine the current installment index based on the month
                const start = new Date(commit.startDate);
                const now = new Date();
                const diffMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
                const index = Math.max(0, diffMonths);

                const installmentId = `${commit.parentExpenseId}_${index}`;
                const expenseRef = doc(db, 'shared_transactions', installmentId);
                const docSnap = await getDoc(expenseRef);

                if (docSnap.exists()) {
                    let membersData: { id: string, name: string }[] = [];
                    try {
                        const groupRef = doc(db, 'groups', commit.groupId);
                        const groupSnap = await getDoc(groupRef);
                        if (groupSnap.exists()) {
                            membersData = groupSnap.data().membersDetail || [];
                        }
                    } catch (e) {
                        console.error("Error fetching group members:", e);
                    }

                    setSelectedHubExpense(docSnap.data());
                    setSelectedGroupId(commit.groupId);
                    setExpenseModalMembers(membersData);
                    setShowExpenseModal(true);
                } else {
                    setSelectedCommitment(commit);
                    setShowDetailModal(true);
                }
            } catch (error) {
                console.error("Error fetching hub expense:", error);
                setSelectedCommitment(commit);
                setShowDetailModal(true);
            }
        } else {
            setSelectedCommitment(commit);
            setShowDetailModal(true);
        }
    };


    const handleEditCommitment = () => {
        if (!selectedCommitment) return;
        setEditingCommitment(selectedCommitment);
        setShowDetailModal(false);
        // Timeout prevents jank by waiting for Detail Modal to close before opening Edit form
        setTimeout(() => {
            if (selectedCommitment.type === 'subscription') {
                setShowAddSubscription(true);
            } else {
                setShowAddModal(true);
            }
        }, 350);
    };

    return (
        <View style={{ backgroundColor: colors.background }} className="flex-1">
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
                    <View className="justify-center">
                        <Text style={{ color: colors.textPrimary }} className="text-2xl font-extrabold tracking-tight leading-7">Este mes</Text>
                        <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest leading-3">{currentMonthYear}</Text>
                    </View>
                </LiquidGlass>

                <LiquidGlass
                    intensity={100}
                    tint={isDark ? "systemThinMaterialDark" : "light"}
                    borderRadius={32}
                    className="flex-row items-center gap-6 rounded-full px-6 h-[64px]"
                >
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                        onPress={() => toggleGhostMode()}
                    >
                        {isGhostMode ? <EyeOff color={colors.textPrimary} size={20} /> : <Eye color={colors.textPrimary} size={20} />}
                    </TouchableOpacity>
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                        onPress={() => {
                            if (guideStep === 'settings') {
                                setGuideStep('income_manager');
                            }
                            setShowSettings(true);
                        }}
                    >
                        <User color={colors.textPrimary} size={20} />
                    </TouchableOpacity>
                </LiquidGlass>
            </View>

            <ScrollView
                className="flex-1 px-4"
                contentContainerStyle={{ paddingTop: insets.top + 100, paddingBottom: 100 }}
                showsVerticalScrollIndicator={false}
                onScroll={(event) => {
                    const offsetY = event.nativeEvent.contentOffset.y;
                    if (guideStep === 'scroll_to_commitments' && offsetY > 100) {
                        setGuideStep('add_commitment');
                    }
                }}
                scrollEventThrottle={16}
            >

                {/* Main Ring / Status Card */}
                <Card className="mb-6 border-0 shadow-xl bg-surface">
                    <CardContent className="pt-8 pb-2 items-center px-4">
                        <CommitmentRing progress={percentage} size={200} strokeWidth={16} />

                        <TouchableOpacity
                            className="bg-surface-hover px-4 py-2 rounded-full mt-4 flex-row items-center gap-2 border"
                            style={{ borderColor: isDark ? '#FFFFFF' : '#000000', opacity: !PLAN_LIMITS[currentPlan].hasSimulator ? 0.6 : 1 }}
                            onPress={() => {
                                if (!PLAN_LIMITS[currentPlan].hasSimulator) {
                                    setPremiumFeature({ name: 'Simulador Premium', limit: 0 });
                                    setShowPremiumModal(true);
                                } else {
                                    Haptics.selectionAsync();
                                    setShowSimulator(true);
                                }
                            }}
                        >
                            {!PLAN_LIMITS[currentPlan].hasSimulator && <Lock size={12} color={isDark ? '#FFFFFF' : '#000000'} />}
                            <Activity size={14} color={isDark ? '#FFFFFF' : '#000000'} />
                            <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-[10px] font-black uppercase tracking-widest">Simulador</Text>
                        </TouchableOpacity>

                        <View className="mt-6 flex-row w-full justify-between items-center px-2">
                            <View className="justify-center">
                                <Text style={{ color: colors.textSecondary }} className="text-[10px] uppercase font-black tracking-[2px] mb-1">Libre para Gastar</Text>
                                <Text style={{ color: colors.textPrimary }} className="text-3xl font-black leading-none">
                                    {formatCurrency(freeToSpend)}
                                </Text>
                            </View>
                            <View className="items-end justify-center">
                                <Text style={{ color: colors.textSecondary }} className="text-[10px] uppercase font-black mb-1">Presupuesto</Text>
                                <Text style={{ color: colors.textPrimary }} className="text-lg font-bold leading-none">{formatCurrency(totalIncome)}</Text>
                            </View>
                        </View>

                        <TouchableOpacity
                            onPress={() => {
                                Haptics.selectionAsync();
                                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                                setShowBreakdown(!showBreakdown);
                            }}
                            activeOpacity={0.7}
                            className="w-full mt-6 py-3 border-t border-border flex-row justify-between items-center px-2"
                        >
                            <Text style={{ color: colors.textSecondary }} className="text-[10px] uppercase font-black tracking-widest">Desglose de Gastos</Text>
                            {showBreakdown ? <ChevronUp size={16} color={colors.textMuted} /> : <ChevronDown size={16} color={colors.textMuted} />}
                        </TouchableOpacity>

                        {showBreakdown && (
                            <View className="w-full mt-4 pb-2 px-2">
                                <View className="flex-row flex-wrap justify-between gap-y-6">
                                    <SummaryItem
                                        icon={<CreditCardIcon size={14} color={colors.textSecondary} />}
                                        label="Compromisos"
                                        value={debtTotal}
                                    />
                                    <SummaryItem
                                        icon={<Repeat size={14} color={colors.textSecondary} />}
                                        label="Suscripciones"
                                        value={subTotal}
                                    />
                                    <SummaryItem
                                        icon={<Archive size={14} color={colors.textSecondary} />}
                                        label="Buckets"
                                        value={bucketsTotal}
                                    />
                                    <SummaryItem
                                        icon={<Wallet size={14} color={colors.textSecondary} />}
                                        label="Gastos Hub"
                                        value={hubTotal}
                                    />
                                </View>
                            </View>
                        )}
                    </CardContent>
                </Card>

                {/* Action Button: REMOVED (now in FAB) */}


                {/* Timeline Chart */}
                <View className="mb-8">
                    <Text style={{ color: colors.textPrimary }} className="text-xl font-bold mb-2 px-2 tracking-tight">Libertad Financiera</Text>
                    <Text style={{ color: colors.textSecondary }} className="text-sm mb-4 px-2">Proyección a {chartPeriod} meses (Libre vs Deudas)</Text>
                    <Card className="border-0 bg-surface p-2">
                        <FinancialFreedomChart
                            commitments={commitments as any}
                            buckets={buckets}
                            monthlyIncome={totalIncome}
                            months={chartPeriod}
                            onPeriodChange={setChartPeriod}
                        />
                    </Card>


                    <View className="flex-row gap-3 mt-4 px-1" style={{ zIndex: guideStep === 'add_commitment' ? 200 : 1 }}>
                        <View style={{ flex: 1, position: 'relative' }}>
                            <Button
                                variant="secondary"
                                className="flex-1 bg-surface border border-border rounded-xl py-4"
                                style={{ width: '100%' }}
                                onPress={() => {
                                    const limit = PLAN_LIMITS[currentPlan].maxDeudas;
                                    if (commitments.filter(c => c.type === 'debt').length >= limit) {
                                        setPremiumFeature({ name: 'Deudas Activas', limit });
                                        setShowPremiumModal(true);
                                    } else {
                                        if (guideStep === 'add_commitment') {
                                            setGuideStep(null);
                                        }
                                        Haptics.selectionAsync();
                                        setShowAddModal(true);
                                    }
                                }}
                            >
                                <View className="flex-row items-center justify-center gap-2">
                                    {commitments.filter(c => c.type === 'debt').length >= PLAN_LIMITS[currentPlan].maxDeudas ? (
                                        <Lock size={16} color={colors.textMuted} />
                                    ) : (
                                        <Plus size={16} color={colors.textPrimary} />
                                    )}
                                    <Text style={{ color: colors.textPrimary }} className="font-bold text-xs uppercase tracking-wider">Compromiso</Text>
                                </View>
                            </Button>
                            <GuidePulse
                                visible={guideStep === 'add_commitment'}
                                message="Crea tu primer compromiso"
                                position={{ top: 5, right: 60 }}
                                messageOffset={{ x: 0, y: 0 }}
                                onSkip={skipTutorial}
                            />
                        </View>
                        <Button
                            variant="secondary"
                            className="flex-1 bg-surface border border-border rounded-xl py-4"
                            onPress={() => {
                                const limit = PLAN_LIMITS[currentPlan].maxSuscripciones;
                                if (commitments.filter(c => c.type === 'subscription').length >= limit) {
                                    setPremiumFeature({ name: 'Suscripciones', limit });
                                    setShowPremiumModal(true);
                                } else {
                                    Haptics.selectionAsync();
                                    setShowAddSubscription(true);
                                }
                            }}
                        >
                            <View className="flex-row items-center justify-center gap-2">
                                {commitments.filter(c => c.type === 'subscription').length >= PLAN_LIMITS[currentPlan].maxSuscripciones ? (
                                    <Lock size={16} color={colors.textMuted} />
                                ) : (
                                    <Plus size={16} color={colors.textPrimary} />
                                )}
                                <Text style={{ color: colors.textPrimary }} className="font-bold text-xs uppercase tracking-wider">Suscripción</Text>
                            </View>
                        </Button>
                    </View>
                </View>

                {/* Dividir la lista en dos secciones */}
                <View className="mb-8">
                    <Text style={{ color: colors.textPrimary }} className="text-xl font-bold mb-4 px-2 tracking-tight">Compromisos Activos</Text>
                    {(() => {
                        const activeDebts = commitments.filter((c) => isCommitmentActiveInMonth(c, now.getMonth(), now.getFullYear()) && c.type !== 'subscription');
                        if (activeDebts.length === 0) {
                            return <Text className="text-gray-500 px-2 italic text-sm">No tienes compromisos activos registrados.</Text>;
                        }

                        const displayedDebts = showAllDebts ? activeDebts : activeDebts.slice(0, 3);

                        return (
                            <>
                                {displayedDebts.map(commit => (
                                    <CommitmentItem
                                        key={commit.id}
                                        commitment={commit}
                                        card={cards.find(card => card.id === commit.cardId)}
                                        onClick={() => handleItemClick(commit)}
                                    />
                                ))}
                                {activeDebts.length > 3 && (
                                    <TouchableOpacity
                                        onPress={() => {
                                            Haptics.selectionAsync();
                                            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                                            setShowAllDebts(!showAllDebts);
                                        }}
                                        className="py-3 items-center justify-center border-t border-border mt-2"
                                        style={{ borderColor: colors.border }}
                                    >
                                        <Text style={{ color: colors.textSecondary }} className="text-xs font-bold uppercase tracking-widest">
                                            {showAllDebts ? 'Ver menos' : `Ver ${activeDebts.length - 3} más`}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </>
                        );
                    })()}
                </View>

                <View className="mb-12">
                    <Text style={{ color: colors.textPrimary }} className="text-xl font-bold mb-4 px-2 tracking-tight">Suscripciones</Text>
                    {(() => {
                        const activeSubs = commitments.filter((c) => isCommitmentActiveInMonth(c, now.getMonth(), now.getFullYear()) && c.type === 'subscription');
                        if (activeSubs.length === 0) {
                            return <Text className="text-gray-500 px-2 italic text-sm">No tienes suscripciones activas registradas.</Text>;
                        }

                        const displayedSubs = showAllSubs ? activeSubs : activeSubs.slice(0, 3);

                        return (
                            <>
                                {displayedSubs.map(commit => (
                                    <CommitmentItem
                                        key={commit.id}
                                        commitment={commit}
                                        card={cards.find(card => card.id === commit.cardId)}
                                        onClick={() => handleItemClick(commit)}
                                    />
                                ))}
                                {activeSubs.length > 3 && (
                                    <TouchableOpacity
                                        onPress={() => {
                                            Haptics.selectionAsync();
                                            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                                            setShowAllSubs(!showAllSubs);
                                        }}
                                        className="py-3 items-center justify-center border-t border-border mt-2"
                                        style={{ borderColor: colors.border }}
                                    >
                                        <Text style={{ color: colors.textSecondary }} className="text-xs font-bold uppercase tracking-widest">
                                            {showAllSubs ? 'Ver menos' : `Ver ${activeSubs.length - 3} más`}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </>
                        );
                    })()}
                </View>


                {/* Bottom Spacer */}
                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Overlays & Modals */}
            <AddCommitmentModal
                isOpen={showAddModal}
                onClose={() => {
                    setShowAddModal(false);
                    setEditingCommitment(null);
                }}
                onSubmit={handleAddCommitment}
                cards={cards}
                initialData={editingCommitment?.type === 'debt' ? editingCommitment : null}
            />

            <AddSubscriptionModal
                isOpen={showAddSubscription}
                onClose={() => {
                    setShowAddSubscription(false);
                    setEditingCommitment(null);
                }}
                onSubmit={handleAddCommitment}
                cards={cards}
                initialData={editingCommitment?.type === 'subscription' ? editingCommitment : null}
            />

            <AddCardModal
                isOpen={showAddCard}
                onClose={() => setShowAddCard(false)}
                onSubmit={(newCard) => console.log('New Card', newCard)}
            />

            <SimulatorModal
                isOpen={showSimulator}
                onClose={() => setShowSimulator(false)}
                monthlyIncome={totalIncome}
                currentCommitted={dummyCommitted}
                onRegistrar={(amount, months) => {
                    setEditingCommitment({
                        type: 'debt',
                        totalAmount: amount,
                        totalMonths: months
                    } as any);
                    setTimeout(() => {
                        setShowAddModal(true);
                    }, 350);
                }}
            />

            <CommitmentDetailModal
                isOpen={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                commitment={selectedCommitment}
                card={cards.find(c => c.id === selectedCommitment?.cardId)}
                onEdit={handleEditCommitment}
                onDelete={handleDeleteCommitment}
            />

            <ExpenseDetailModal
                isOpen={showExpenseModal}
                onClose={() => setShowExpenseModal(false)}
                expense={selectedHubExpense}
                currentUserId={user?.uid}
                groupId={selectedGroupId}
                members={expenseModalMembers}
                onUpdateExpense={setSelectedHubExpense}
            />

            <GuideArrow
                visible={guideStep === 'scroll_to_commitments'}
                message="Desliza hacia abajo para continuar"
            />

            <UserSettingsModal
                isOpen={showSettings}
                onClose={() => setShowSettings(false)}
            />

            <PremiumFeatureModal
                isOpen={showPremiumModal}
                onClose={() => setShowPremiumModal(false)}
                featureName={premiumFeature.name}
                limitValue={premiumFeature.limit}
            />

            {/* Guide Step 1: Pulsing Settings Icon */}
            <GuidePulse
                visible={guideStep === 'settings'}
                message="Comencemos por configurar tu primer ingreso"
                position={{
                    top: (Platform.OS === 'android' ? 13 : insets.top) + 13,
                    right: 33 // 16 (px-4) + 24 (LiquidGlass px-6) + 20 (half button)
                }}
                messageOffset={{ x: -35, y: 10 }}
                onSkip={skipTutorial}
            />
        </View >
    );
}

function SummaryItem({ icon, label, value }: { icon: any, label: string, value: number }) {
    const { colors } = useTheme();
    return (
        <View style={{ width: '48%' }} className="flex-row items-center gap-3">
            <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="w-8 h-8 rounded-lg border items-center justify-center">
                {icon}
            </View>
            <View className="justify-center">
                <Text style={{ color: colors.textSecondary, lineHeight: 10 }} className="text-[9px] uppercase font-black tracking-wider mb-0.5">{label}</Text>
                <Text style={{ color: colors.textPrimary, lineHeight: 16 }} className="text-sm font-bold">{formatCurrency(value)}</Text>
            </View>
        </View>
    );
}
