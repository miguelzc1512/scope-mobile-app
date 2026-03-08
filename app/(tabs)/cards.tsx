import React, { useState } from 'react';
import { View, Text, FlatList, Platform, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LiquidGlass } from '../../components/ui/LiquidGlass';
import { HolographicCard } from '../../components/cards/HolographicCard';
import { AddCardModal } from '../../components/cards/AddCardModal';
import { CardDetailModal } from '../../components/cards/CardDetailModal';
import { AddCommitmentModal } from '../../components/commitments/AddCommitmentModal';
import { AddSubscriptionModal } from '../../components/commitments/AddSubscriptionModal';
import { Plus, Eye, EyeOff } from 'lucide-react-native';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { useColorScheme } from 'nativewind';
import { Colors } from '../../utils/theme';
import type { CreditCard, Commitment } from '../../types';

export default function CardsScreen() {
    const { isGhostMode, toggleGhostMode } = useAppStore();
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';
    const theme = isDark ? Colors.dark : Colors.light;

    // In a real app, these would come from the store
    const [cards, setCards] = useState<CreditCard[]>([
        { id: '1', userId: 'user1', alias: 'Amex Platinum', color: 'card-silver', icon: 'amex', last4Digits: '1004', cutoffDay: 5, paymentDueDay: 20, limit: 150000, used: 45000 },
        { id: '2', userId: 'user1', alias: 'Santander Infinite', color: 'card-black-metal', icon: 'mastercard', last4Digits: '9211', cutoffDay: 12, paymentDueDay: 28, limit: 80000, used: 12000 },
        { id: '3', userId: 'user1', alias: 'Hey Banco Oro', color: 'card-gold', icon: 'visa', last4Digits: '4452', cutoffDay: 1, paymentDueDay: 15, limit: 35000, used: 28000 }
    ]);

    // Dummy commitments for detailed view integration
    const [commitments, setCommitments] = useState<Commitment[]>([
        { id: '1', name: 'MacBook Pro M3', type: 'debt', monthlyAmount: 4500, totalAmount: 54000, startDate: new Date('2023-11-01'), totalMonths: 12, active: true, cardId: '1' },
        { id: '2', name: 'Netflix Premium', type: 'subscription', monthlyAmount: 299, startDate: new Date(), totalMonths: 999, active: true, cardId: '2' },
        { id: '3', name: 'Xbox Series X', type: 'debt', monthlyAmount: 1100, totalAmount: 13200, startDate: new Date('2024-01-15'), totalMonths: 12, active: true, cardId: '1' },
    ]);

    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedCard, setSelectedCard] = useState<CreditCard | null>(null);
    const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);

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
            setCards(prev => prev.map(c => c.id === newCard.id ? { ...c, ...newCard } as CreditCard : c));
        } else {
            const id = Date.now().toString();
            setCards(prev => [...prev, { ...newCard, id, userId: 'user1' } as CreditCard]);
        }
        setEditingCard(null);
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
        setCommitments(prev => prev.map(c => c.id === updated.id ? { ...c, ...updated } as Commitment : c));
        setEditingCommitment(null);
    };

    const insets = useSafeAreaInsets();

    return (
        <View className="flex-1 bg-background">
            {/* Standard LiquidGlass Header */}
            <View
                style={{ paddingTop: Platform.OS === 'android' ? 32 : insets.top }}
                className="absolute top-0 left-0 right-0 z-20 flex-row items-center justify-between px-4 pb-4"
            >
                <LiquidGlass
                    intensity={100}
                    tint={"systemThinMaterialDark"}
                    borderRadius={32}
                    className="flex-row items-center px-8 h-[64px] gap-2"
                >
                    <View className="flex-row items-center gap-2">
                        <Text className="text-2xl font-extrabold text-primary tracking-tight">Tarjetas</Text>
                        <View className="bg-surface px-2 py-0.5 rounded-full border border-border">
                            <Text className="text-[10px] text-secondary font-bold uppercase tracking-widest leading-3">{cards.length}</Text>
                        </View>
                    </View>
                </LiquidGlass>

                <LiquidGlass
                    intensity={100}
                    tint="systemThinMaterialDark"
                    borderRadius={32}
                    className="flex-row items-center gap-6 rounded-full px-6 h-[64px]"
                >
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                        onPress={() => toggleGhostMode()}
                    >
                        {isGhostMode ? <EyeOff color={theme.textPrimary} size={20} /> : <Eye color={theme.textPrimary} size={20} />}
                    </TouchableOpacity>
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                        onPress={() => setShowAddModal(true)}
                    >
                        <Plus color={theme.textPrimary} size={20} />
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
                                        <Text className="text-secondary text-[10px] font-bold uppercase tracking-widest">Saldo Utilizado</Text>
                                        <Text className="text-primary font-bold">{isGhostMode ? '••••' : formatCurrency(item.used || 0)}</Text>
                                    </View>
                                    <View className="items-end">
                                        <Text className="text-secondary text-[10px] font-bold uppercase tracking-widest">Disponible</Text>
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
                        <TouchableOpacity onPress={() => setShowAddModal(true)} className="bg-white px-8 py-4 rounded-full">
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
                onDelete={(id) => setCards(prev => prev.filter(c => c.id !== id))}
                onEdit={handleEditCard}
                onEditCommitment={handleEditCommitment}
                onAddCommitment={(cardId) => {
                    setShowDetailModal(false);
                    setTimeout(() => {
                        setEditingCommitment({ cardId } as any);
                        setShowAddCommitment(true);
                    }, 350);
                }}
                onAddSubscription={(cardId) => {
                    setShowDetailModal(false);
                    setTimeout(() => {
                        setEditingCommitment({ cardId } as any);
                        setShowAddSubscription(true);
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
        </View>
    );
}
