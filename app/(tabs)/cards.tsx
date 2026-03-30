import React, { useState } from 'react';
import { View, Text, FlatList, Platform, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LiquidGlass } from '../../components/ui/LiquidGlass';
import { HolographicCard } from '../../components/cards/HolographicCard';
import { AddCardModal } from '../../components/cards/AddCardModal';
import { GuidePulse } from '../../components/ui/GuidePulse';
import { CardDetailModal } from '../../components/cards/CardDetailModal';
import { AddCommitmentModal } from '../../components/commitments/AddCommitmentModal';
import { AddSubscriptionModal } from '../../components/commitments/AddSubscriptionModal';
import { Plus, Eye, EyeOff, Lock } from 'lucide-react-native';
import { useAppStore } from '../../store/appStore';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/currency';
import type { CreditCard, Commitment } from '../../types';
import { calculateCardUsed } from '../../utils/cardHelpers';
import { PLAN_LIMITS } from '../../utils/planLimits';
import { PremiumFeatureModal } from '../../components/ui/PremiumFeatureModal';
import { NotificationService } from '../../services/notifications/NotificationService';

export default function CardsScreen() {
    const { user, isGhostMode, toggleGhostMode, cards, commitments, deleteCard, addCard, updateCard, updateCommitment, currentPlan, guideStep, setGuideStep, skipTutorial } = useAppStore();
    const { colors, isDark } = useTheme();

    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedCard, setSelectedCard] = useState<CreditCard | null>(null);
    const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showPremiumModal, setShowPremiumModal] = useState(false);
    const [premiumFeature, setPremiumFeature] = useState<{ name: string, limit: number }>({ name: '', limit: 0 });

    const [editingCommitment, setEditingCommitment] = useState<Commitment | null>(null);
    const [showAddCommitment, setShowAddCommitment] = useState(false);
    const [showAddSubscription, setShowAddSubscription] = useState(false);

    // Used to safely sequence modal presentations to avoid iOS freezes
    const [actionAfterDetail, setActionAfterDetail] = useState<(() => void) | null>(null);

    const handleCardPress = (card: CreditCard) => {
        setSelectedCard(card);
        setShowDetailModal(true);
    };

    const handleAddCard = (newCard: Partial<CreditCard>) => {
        let cardToNotify: CreditCard;
        if (newCard.id) {
            cardToNotify = { ...newCard } as CreditCard;
            updateCard(cardToNotify);
        } else {
            if (!user?.uid) return;
            const id = `c${Date.now()}`;
            cardToNotify = { ...newCard, userId: user.uid, id } as CreditCard;
            addCard(cardToNotify);
        }

        // Programar notificaciones para la tarjeta
        NotificationService.scheduleCardNotifications(cardToNotify);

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
        setActionAfterDetail(() => () => setShowAddModal(true));
        setShowDetailModal(false);
    };

    const handleEditCommitment = (commitment: Commitment) => {
        setEditingCommitment(commitment);
        if (commitment.type === 'subscription') {
            setShowAddSubscription(true);
        } else {
            setShowAddCommitment(true);
        }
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
                    style={{ overflow: guideStep === 'add_card' ? 'visible' : 'hidden' }}
                >
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                        onPress={() => toggleGhostMode()}
                    >
                        {isGhostMode ? <EyeOff color={colors.textPrimary} size={20} /> : <Eye color={colors.textPrimary} size={20} />}
                    </TouchableOpacity>
                    <View style={{ position: 'relative', zIndex: 100 }}>
                        <TouchableOpacity
                            className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                            onPress={() => {
                                triggerAddCard();
                            }}
                        >
                            {cards.length >= PLAN_LIMITS[currentPlan].maxTarjetas ? (
                                <Lock color={colors.textPrimary} size={18} />
                            ) : (
                                <Plus color={colors.textPrimary} size={20} />
                            )}
                        </TouchableOpacity>
                        <GuidePulse
                            visible={guideStep === 'add_card'}
                            message="Agrega tu primera tarjeta aquí"
                            position={{ top: -2, left: -2 }}
                            messageOffset={{ x: -40, y: 10 }}
                            onSkip={skipTutorial}
                        />
                    </View>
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
                    const cardCommitments = commitments.filter(c => c.cardId === item.id);
                    const calculatedUsed = calculateCardUsed(commitments.filter(c => c.cardId === item.id));
                    const usage = item.creditLimit ? (calculatedUsed / item.creditLimit) * 100 : 0;
                    const isNearLimit = usage > 85;
                    return (
                        <View>
                            <TouchableOpacity activeOpacity={0.9} onPress={() => handleCardPress(item)}>
                                <HolographicCard card={item} />
                            </TouchableOpacity>

                            <View className="mt-4 px-2">
                                <View className="flex-row justify-between items-end mb-2">
                                    <View>
                                        <Text style={{ color: isDark ? '#FFFFFF' : colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest">Saldo Utilizado</Text>
                                        <Text style={{ color: colors.textPrimary }} className="font-bold">{isGhostMode ? '••••' : formatCurrency(calculatedUsed)}</Text>
                                    </View>
                                    <View>
                                        <Text style={{ color: colors.textMuted }} className="text-[10px] uppercase font-bold tracking-wider mb-0.5">Disponible</Text>
                                        <Text className="text-emerald-400 font-bold">{isGhostMode ? '••••' : formatCurrency((item.creditLimit || 0) - calculatedUsed)}</Text>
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
                onFullyClosed={() => {
                    if (actionAfterDetail) {
                        actionAfterDetail();
                        setActionAfterDetail(null);
                    }
                }}
                card={selectedCard}
                commitments={commitments.filter(c => c.cardId === selectedCard?.id)}
                onDelete={(id) => deleteCard(id)}
                onEdit={handleEditCard}
                onEditCommitment={handleEditCommitment}
                onAddCommitment={(cardId) => {
                    const limit = PLAN_LIMITS[currentPlan].maxDeudas;
                    const currentCount = commitments.filter(c => c.type === 'debt').length;
                    if (currentCount >= limit) {
                        setPremiumFeature({ name: 'Deudas y Compromisos', limit });
                        setActionAfterDetail(() => () => setShowPremiumModal(true));
                        setShowDetailModal(false);
                    } else {
                        setEditingCommitment({ cardId } as any);
                        setActionAfterDetail(() => () => setShowAddCommitment(true));
                        setShowDetailModal(false);
                    }
                }}
                onAddSubscription={(cardId) => {
                    const limit = PLAN_LIMITS[currentPlan].maxSuscripciones;
                    const currentCount = commitments.filter(c => c.type === 'subscription').length;
                    if (currentCount >= limit) {
                        setPremiumFeature({ name: 'Suscripciones', limit });
                        setActionAfterDetail(() => () => setShowPremiumModal(true));
                        setShowDetailModal(false);
                    } else {
                        setEditingCommitment({ cardId } as any);
                        setActionAfterDetail(() => () => setShowAddSubscription(true));
                        setShowDetailModal(false);
                    }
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
