import { useState } from 'react';
import { View, Text, ScrollView, Platform, TouchableOpacity, LayoutAnimation } from 'react-native';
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
import { Settings, User, Eye, EyeOff, CreditCard as CreditCardIcon, Repeat, Archive, Wallet, ChevronDown, ChevronUp, Plus, Activity } from 'lucide-react-native';
import { useAppStore } from '../../store/appStore';
import { formatCurrency } from '../../utils/currency';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import * as Haptics from 'expo-haptics';
import type { Commitment, CreditCard } from '../../types';

const DUMMY_CARDS: CreditCard[] = [
    { id: 'c1', alias: 'Amex Platinum', color: 'card-silver', icon: 'amex', last4Digits: '1004', userId: '1' },
    { id: 'c2', alias: 'Santander', color: 'card-black-metal', icon: 'mastercard', last4Digits: '9211', userId: '1' },
];

export default function DashboardScreen() {
    const { isGhostMode, toggleGhostMode, primaryIncome: dummyIncome } = useAppStore();
    const [commitments, setCommitments] = useState<Commitment[]>([
        { id: '1', name: 'MacBook Pro M3', type: 'debt', monthlyAmount: 4500, totalAmount: 54000, startDate: new Date('2023-11-01'), totalMonths: 12, active: true, cardId: 'c1' },
        { id: '2', name: 'Netflix Premium', type: 'subscription', monthlyAmount: 299, startDate: new Date(), totalMonths: 999, active: true, cardId: 'c2' },
        { id: '3', name: 'Xbox Series X', type: 'debt', monthlyAmount: 1100, totalAmount: 13200, startDate: new Date('2024-01-15'), totalMonths: 12, active: true, cardId: 'c1' },
    ]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showAddSubscription, setShowAddSubscription] = useState(false);
    const [showAddCard, setShowAddCard] = useState(false);
    const [showSimulator, setShowSimulator] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [selectedCommitment, setSelectedCommitment] = useState<any>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showBreakdown, setShowBreakdown] = useState(false);
    const [editingCommitment, setEditingCommitment] = useState<Commitment | null>(null);

    const debtTotal = commitments.reduce((acc, c) => acc + (c.active && c.type === 'debt' ? c.monthlyAmount : 0), 0);
    const subTotal = commitments.reduce((acc, c) => acc + (c.active && c.type === 'subscription' ? c.monthlyAmount : 0), 0);
    const bucketsTotal = dummyIncome * 0.15; // 15% Savings Goal (Aesthetic placeholder)
    const hubTotal = 1500; // Other liabilities (Aesthetic placeholder)

    const dummyCommitted = debtTotal + subTotal + bucketsTotal + hubTotal;
    const freeToSpend = dummyIncome - dummyCommitted;
    const percentage = (dummyCommitted / dummyIncome) * 100;

    const currentMonthYear = format(new Date(), "MMMM yyyy", { locale: es });
    const insets = useSafeAreaInsets();

    const handleAddCommitment = (newCommit: Partial<Commitment>) => {
        if (newCommit.id) {
            setCommitments(prev => prev.map(c => c.id === newCommit.id ? { ...c, ...newCommit } as Commitment : c));
        } else {
            const id = Date.now().toString();
            setCommitments(prev => [...prev, { ...newCommit, id, active: true } as Commitment]);
        }
        setEditingCommitment(null);
    };
    const handleDeleteCommitment = (id: string) => {
        setCommitments(prev => prev.filter(c => c.id !== id));
    };

    const handleItemClick = (commit: Commitment) => {
        setSelectedCommitment(commit);
        setShowDetailModal(true);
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
        <View className="flex-1 bg-black">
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
                        <Text className="text-2xl font-extrabold text-[#E0E0E0] tracking-tight leading-7">Este mes</Text>
                        <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-3">{currentMonthYear}</Text>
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
                        onPress={() => setShowSettings(true)}
                    >
                        <User color="#E0E0E0" size={20} />
                    </TouchableOpacity>
                </LiquidGlass>
            </View>

            <ScrollView
                className="flex-1 px-4"
                contentContainerStyle={{ paddingTop: insets.top + 100, paddingBottom: 100 }}
                showsVerticalScrollIndicator={false}
            >

                {/* Main Ring / Status Card */}
                <Card className="mb-6 border-0 shadow-xl bg-[#1A1A1A]">
                    <CardContent className="pt-8 pb-2 items-center px-4">
                        <CommitmentRing progress={percentage} size={200} strokeWidth={16} />

                        <TouchableOpacity
                            className="bg-[#2D2D2D] px-4 py-2 rounded-full mt-4 flex-row items-center gap-2 border border-[#404040]"
                            onPress={() => {
                                Haptics.selectionAsync();
                                setShowSimulator(true);
                            }}
                        >
                            <Activity size={14} color="#E0E0E0" />
                            <Text className="text-[#E0E0E0] text-[10px] font-black uppercase tracking-widest">Simulador</Text>
                        </TouchableOpacity>

                        <View className="mt-6 flex-row w-full justify-between items-center px-2">
                            <View className="justify-center">
                                <Text className="text-[10px] text-gray-500 uppercase font-black tracking-[2px] mb-1">Libre para Gastar</Text>
                                <Text className="text-3xl font-black text-[#E0E0E0] leading-none">
                                    {formatCurrency(freeToSpend)}
                                </Text>
                            </View>
                            <View className="items-end justify-center">
                                <Text className="text-[10px] text-gray-500 uppercase font-black mb-1">Presupuesto</Text>
                                <Text className="text-lg font-bold text-[#E0E0E0] leading-none">{formatCurrency(dummyIncome)}</Text>
                            </View>
                        </View>

                        <TouchableOpacity
                            onPress={() => {
                                Haptics.selectionAsync();
                                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                                setShowBreakdown(!showBreakdown);
                            }}
                            activeOpacity={0.7}
                            className="w-full mt-6 py-3 border-t border-zinc-800/50 flex-row justify-between items-center px-2"
                        >
                            <Text className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Desglose de Gastos</Text>
                            {showBreakdown ? <ChevronUp size={16} color="#4B5563" /> : <ChevronDown size={16} color="#4B5563" />}
                        </TouchableOpacity>

                        {showBreakdown && (
                            <View className="w-full mt-4 pb-2 px-2">
                                <View className="flex-row flex-wrap justify-between gap-y-6">
                                    <SummaryItem
                                        icon={<CreditCardIcon size={14} color="#9CA3AF" />}
                                        label="Compromisos"
                                        value={debtTotal}
                                    />
                                    <SummaryItem
                                        icon={<Repeat size={14} color="#9CA3AF" />}
                                        label="Suscripciones"
                                        value={subTotal}
                                    />
                                    <SummaryItem
                                        icon={<Archive size={14} color="#9CA3AF" />}
                                        label="Buckets"
                                        value={bucketsTotal}
                                    />
                                    <SummaryItem
                                        icon={<Wallet size={14} color="#9CA3AF" />}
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
                    <Text className="text-xl font-bold text-[#E0E0E0] mb-2 px-2 tracking-tight">Libertad Financiera</Text>
                    <Text className="text-sm text-gray-500 mb-4 px-2">Proyección a 24 meses (Libre vs Deudas)</Text>
                    <Card className="border-0 bg-[#1A1A1A] p-2">
                        <FinancialFreedomChart
                            commitments={commitments as any}
                            monthlyIncome={dummyIncome}
                            months={12}
                        />
                    </Card>

                    <View className="flex-row gap-3 mt-4 px-1">
                        <Button
                            variant="secondary"
                            className="flex-1 bg-[#1A1A1A] border border-[#333333] rounded-xl py-4"
                            onPress={() => {
                                Haptics.selectionAsync();
                                setShowAddModal(true);
                            }}
                        >
                            <View className="flex-row items-center justify-center gap-2">
                                <Plus size={16} color="#E0E0E0" />
                                <Text className="text-[#E0E0E0] font-bold text-xs uppercase tracking-wider">Compromiso</Text>
                            </View>
                        </Button>
                        <Button
                            variant="secondary"
                            className="flex-1 bg-[#1A1A1A] border border-[#333333] rounded-xl py-4"
                            onPress={() => {
                                Haptics.selectionAsync();
                                setShowAddSubscription(true);
                            }}
                        >
                            <View className="flex-row items-center justify-center gap-2">
                                <Plus size={16} color="#E0E0E0" />
                                <Text className="text-[#E0E0E0] font-bold text-xs uppercase tracking-wider">Suscripción</Text>
                            </View>
                        </Button>
                    </View>
                </View>

                {/* Dividir la lista en dos secciones */}
                <View className="mb-8">
                    <Text className="text-xl font-bold text-[#E0E0E0] mb-4 px-2 tracking-tight">Compromisos Activos</Text>
                    {commitments.filter((c) => c.active && c.type !== 'subscription').length > 0 ? (
                        commitments
                            .filter((c) => c.active && c.type !== 'subscription')
                            .map(commit => (
                                <CommitmentItem
                                    key={commit.id}
                                    commitment={commit}
                                    card={DUMMY_CARDS.find(card => card.id === commit.cardId)}
                                    onClick={() => handleItemClick(commit)}
                                />
                            ))
                    ) : (
                        <Text className="text-gray-500 px-2 italic text-sm">No tienes compromisos activos registrados.</Text>
                    )}
                </View>

                <View className="mb-12">
                    <Text className="text-xl font-bold text-[#E0E0E0] mb-4 px-2 tracking-tight">Suscripciones</Text>
                    {commitments.filter((c) => c.active && c.type === 'subscription').length > 0 ? (
                        commitments
                            .filter((c) => c.active && c.type === 'subscription')
                            .map(commit => (
                                <CommitmentItem
                                    key={commit.id}
                                    commitment={commit}
                                    card={DUMMY_CARDS.find(card => card.id === commit.cardId)}
                                    onClick={() => handleItemClick(commit)}
                                />
                            ))
                    ) : (
                        <Text className="text-gray-500 px-2 italic text-sm">No tienes suscripciones activas registradas.</Text>
                    )}
                </View>

            </ScrollView>

            {/* Overlays & Modals */}
            <AddCommitmentModal
                isOpen={showAddModal}
                onClose={() => {
                    setShowAddModal(false);
                    setEditingCommitment(null);
                }}
                onSubmit={handleAddCommitment}
                cards={DUMMY_CARDS}
                initialData={editingCommitment?.type === 'debt' ? editingCommitment : null}
            />

            <AddSubscriptionModal
                isOpen={showAddSubscription}
                onClose={() => {
                    setShowAddSubscription(false);
                    setEditingCommitment(null);
                }}
                onSubmit={handleAddCommitment}
                cards={DUMMY_CARDS}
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
                monthlyIncome={dummyIncome}
                currentCommitted={dummyCommitted}
            />

            <CommitmentDetailModal
                isOpen={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                commitment={selectedCommitment}
                card={DUMMY_CARDS.find(c => c.id === selectedCommitment?.cardId)}
                onEdit={handleEditCommitment}
                onDelete={handleDeleteCommitment}
            />

            <UserSettingsModal
                isOpen={showSettings}
                onClose={() => setShowSettings(false)}
            />
        </View>
    );
}

function SummaryItem({ icon, label, value }: { icon: any, label: string, value: number }) {
    return (
        <View style={{ width: '48%' }} className="flex-row items-center gap-3">
            <View className="w-8 h-8 rounded-lg bg-[#121212] border border-zinc-800 items-center justify-center">
                {icon}
            </View>
            <View className="justify-center">
                <Text className="text-[9px] text-gray-500 uppercase font-black tracking-wider mb-0.5" style={{ lineHeight: 10 }}>{label}</Text>
                <Text className="text-sm font-bold text-[#E0E0E0]" style={{ lineHeight: 16 }}>{formatCurrency(value)}</Text>
            </View>
        </View>
    );
}
