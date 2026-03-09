import React, { useState } from 'react';
import { View, Text, FlatList, Platform, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LiquidGlass } from '../../components/ui/LiquidGlass';
import { HolographicCard } from '../../components/cards/HolographicCard';
import { AddCardModal } from '../../components/cards/AddCardModal';
import { CardDetailModal } from '../../components/cards/CardDetailModal';
import { AddCommitmentModal } from '../../components/commitments/AddCommitmentModal';
import { AddSubscriptionModal } from '../../components/commitments/AddSubscriptionModal';
import { Plus, Eye, EyeOff, Lock } from 'lucide-react-native';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { useTheme } from '../../context/ThemeContext';
import type { CreditCard, Commitment } from '../../types';
import { PLAN_LIMITS } from '../../utils/planLimits';
import { PremiumFeatureModal } from '../../components/ui/PremiumFeatureModal';

export default function CardsScreen() {
    const { user, isGhostMode, toggleGhostMode, cards, commitments, deleteCard, addCard, updateCard, updateCommitment, currentPlan } = useAppStore();
    const { colors, isDark } = useTheme();

    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedCard, setSelectedCard] = useState<CreditCard | null>(null);
    const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showPremiumModal, setShowPremiumModal] = useState(false);
    const [premiumFeature, setPremiumFeature] = useState<{ name: string, limit: number }>({ name: '', limit: 0 });

    // States for commitment editing
    const [editingCommitment, setEditingCommitment] = useState<Commitment | null>(null);
    const [showAddCommitment, setShowAddCommitment] = useState(false);
    const [showAddSubscription, setShowAddSubscription] = useState(false);

    const handleCardPress = (card: CreditCard) => {
        setSelectedCard(card);
        setShowDetailModal(true);
    };

    const handleAddCard = (newCard: Partial<CreditCard>) => {
        if (newCard.id) {
            updateCard({ ...newCard } as CreditCard);
        } else {
            if (!user?.uid) return;
            addCard({ ...newCard, userId: user.uid } as CreditCard);
        }
        setEditingCard(null);
    };

    const triggerAddCard = () => {
        const limit = PLAN_LIMITS[currentPlan].maxTarjetas;
        if (cards.length >= limit) {
            setPremiumFeature({ name: 'Tarjetas de Crédito', limit });
            setShowPremiumModal(true);
        } else {
            setShowAddModal(true);
        }
    };

    const triggerAddCommitment = () => {
        const limit = PLAN_LIMITS[currentPlan].maxDeudas;
        const currentCount = commitments.filter(c => c.type === 'debt').length;
        if (currentCount >= limit) {
            setPremiumFeature({ name: 'Deudas y Compromisos', limit });
            setShowPremiumModal(true);
        } else {
            setShowAddCommitment(true);
        }
    };

    const triggerAddSubscription = () => {
        const limit = PLAN_LIMITS[currentPlan].maxSuscripciones;
        const currentCount = commitments.filter(c => c.type === 'subscription').length;
        if (currentCount >= limit) {
            setPremiumFeature({ name: 'Suscripciones', limit });
            setShowPremiumModal(true);
        } else {
            setShowAddSubscription(true);
        }
    };

    const handleEditCard = () => {
        if (!selectedCard) return;
        setEditingCard(selectedCard);
        setShowDetailModal(false);
        setTimeout(() => {
            setShowAddModal(true);
        }, 350);
    };

    const handleEditCommitment = (commitment: Commitment) => {
        setEditingCommitment(commitment);
        // Add a small delay to allow CardDetailModal to close
        setTimeout(() => {
            if (commitment.type === 'subscription') {
                setShowAddSubscription(true);
            } else {
                setShowAddCommitment(true);
            }
        }, 350);
    };

    const handleSaveCommitment = (updated: Partial<Commitment>) => {
        updateCommitment(updated as Commitment);
        setEditingCommitment(null);
    };

    const insets = useSafeAreaInsets();

    return (
        <View style={{ backgroundColor: colors.background }} className="flex-1">
            {/* Standard LiquidGlass Header */}
            <View
                style={{ paddingTop: Platform.OS === 'android' ? 32 : insets.top }}
                className="absolute top-0 left-0 right-0 z-20 flex-row items-center justify-between px-4 pb-4"
            >
                <LiquidGlass
                    intensity={100}
                    tint={isDark ? "systemThinMaterialDark" : "light"}
                    borderRadius={32}
                    className="flex-row items-center px-8 h-[64px]"
                >
                    <View className="flex-row items-center gap-2">
                        <Text style={{ color: colors.textPrimary }} className="text-2xl font-extrabold tracking-tight">Tarjetas</Text>
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="px-2 py-0.5 rounded-full border">
                            <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest leading-3">{cards.length}</Text>
                        </View>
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
                        onPress={triggerAddCard}
                    >
                        {cards.length >= PLAN_LIMITS[currentPlan].maxTarjetas ? (
                            <Lock color={colors.textPrimary} size={18} />
                        ) : (
                            <Plus color={colors.textPrimary} size={20} />
                        )}
                    </TouchableOpacity>
                </LiquidGlass>
            </View>

            {/* Listado de Tarjetas Estándar */}
            <FlatList
                data={cards}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{
                    paddingHorizontal: 24,
                    paddingBottom: 100,
                    paddingTop: insets.top + 100
                }}
                showsVerticalScrollIndicator={false}
                ItemSeparatorComponent={() => <View className="h-12" />}
                renderItem={({ item }) => {
                    const usage = item.limit ? (item.used! / item.limit) * 100 : 0;
                    return (
                        <View>
                            <TouchableOpacity activeOpacity={0.9} onPress={() => handleCardPress(item)}>
                                <HolographicCard card={item} />
                            </TouchableOpacity>

                            <View className="mt-4 px-2">
                                <View className="flex-row justify-between items-end mb-2">
                                    <View>
                                        <Text style={{ color: isDark ? '#FFFFFF' : colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest">Saldo Utilizado</Text>
                                        <Text style={{ color: colors.textPrimary }} className="font-bold">{isGhostMode ? '••••' : formatCurrency(item.used || 0)}</Text>
                                    </View>
                                    <View className="items-end">
                                        <Text style={{ color: isDark ? '#FFFFFF' : colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest">Disponible</Text>
                                        <Text className="text-emerald-400 font-bold">{isGhostMode ? '••••' : formatCurrency((item.limit || 0) - (item.used || 0))}</Text>
                                    </View>
                                </View>
                                <View className="h-1.5 bg-background rounded-full overflow-hidden">
                                    <View
                                        style={{ width: `${Math.min(usage, 100)}%` }}
                                        className={`h-full ${usage > 80 ? 'bg-rose-500' : usage > 40 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                    />
                                </View>
                            </View>
                        </View>
                    );
                }}
                ListEmptyComponent={() => (
                    <View className="flex-1 justify-center items-center mt-20 px-8">
                        <Text className="text-gray-500 text-center mb-6">Aún no tienes tarjetas registradas.</Text>
                        <TouchableOpacity onPress={triggerAddCard} className="bg-white px-8 py-4 rounded-full">
                            <Text className="text-black font-bold uppercase tracking-widest text-xs">Añadir Tarjeta</Text>
                        </TouchableOpacity>
                    </View>
                )}
            />

            <AddCardModal
                isOpen={showAddModal}
                onClose={() => { setShowAddModal(false); setEditingCard(null); }}
                onSubmit={handleAddCard}
                initialData={editingCard}
            />

            <CardDetailModal
                isOpen={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                card={selectedCard}
                commitments={commitments.filter(c => c.cardId === selectedCard?.id)}
                onDelete={(id) => deleteCard(id)}
                onEdit={handleEditCard}
                onEditCommitment={handleEditCommitment}
                onAddCommitment={(cardId) => {
                    setShowDetailModal(false);
                    setTimeout(() => {
                        const limit = PLAN_LIMITS[currentPlan].maxDeudas;
                        const currentCount = commitments.filter(c => c.type === 'debt').length;
                        if (currentCount >= limit) {
                            setPremiumFeature({ name: 'Deudas y Compromisos', limit });
                            setShowPremiumModal(true);
                        } else {
                            setEditingCommitment({ cardId } as any);
                            setShowAddCommitment(true);
                        }
                    }, 350);
                }}
                onAddSubscription={(cardId) => {
                    setShowDetailModal(false);
                    setTimeout(() => {
                        const limit = PLAN_LIMITS[currentPlan].maxSuscripciones;
                        const currentCount = commitments.filter(c => c.type === 'subscription').length;
                        if (currentCount >= limit) {
                            setPremiumFeature({ name: 'Suscripciones', limit });
                            setShowPremiumModal(true);
                        } else {
                            setEditingCommitment({ cardId } as any);
                            setShowAddSubscription(true);
                        }
                    }, 350);
                }}
            />

            <AddCommitmentModal
                isOpen={showAddCommitment}
                onClose={() => { setShowAddCommitment(false); setEditingCommitment(null); }}
                onSubmit={handleSaveCommitment}
                cards={cards}
                initialData={editingCommitment}
            />

            <AddSubscriptionModal
                isOpen={showAddSubscription}
                onClose={() => { setShowAddSubscription(false); setEditingCommitment(null); }}
                onSubmit={handleSaveCommitment}
                cards={cards}
                initialData={editingCommitment}
            />

            <PremiumFeatureModal
                isOpen={showPremiumModal}
                onClose={() => setShowPremiumModal(false)}
                featureName={premiumFeature.name}
                limitValue={premiumFeature.limit}
            />
        </View>
    );
}
