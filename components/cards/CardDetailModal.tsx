import * as React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, LayoutAnimation } from 'react-native';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import {
    CreditCard as CreditCardIcon,
    Trash2 as TrashIcon,
    Edit3 as EditIcon,
    Info as InfoIcon,
    ChevronLeft as ChevronLeftIcon,
    ChevronRight as ChevronRightIcon,
    Plus as PlusIcon,
    Lock as LockIcon
} from 'lucide-react-native';
import { PLAN_LIMITS } from '../../utils/planLimits';

import { useAppStore } from '../../store/appStore';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/currency';
import { calculateCardUsed } from '../../utils/cardHelpers';
import type { CreditCard, Commitment } from '../../types';
import { CommitmentItem } from '../commitments/CommitmentItem';
import { CommitmentDetailModal } from '../commitments/CommitmentDetailModal';
import { format, addMonths, subMonths, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';

interface CardDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    card: CreditCard | null;
    commitments?: Commitment[];
    onDelete: (id: string) => void;
    onEdit: (card: CreditCard) => void;
    onEditCommitment?: (commitment: Commitment) => void;
    onAddCommitment?: (cardId: string) => void;
    onAddSubscription?: (cardId: string) => void;
    onFullyClosed?: () => void;
}

export function CardDetailModal({
    isOpen,
    onClose,
    card,
    commitments = [],
    onDelete,
    onEdit,
    onEditCommitment,
    onAddCommitment,
    onAddSubscription,
    onFullyClosed
}: CardDetailModalProps) {
    const { colors, isDark } = useTheme();
    const { isGhostMode, currentPlan } = useAppStore();
    const [selectedDate, setSelectedDate] = React.useState(new Date());

    // State for nested commitment detail
    const [selectedCommitment, setSelectedCommitment] = React.useState<Commitment | null>(null);
    const [isCommitmentDetailOpen, setIsCommitmentDetailOpen] = React.useState(false);
    const [showAllCardCommitments, setShowAllCardCommitments] = React.useState(false);

    if (!card) return null;

    const totalUsed = calculateCardUsed(commitments);
    const creditLimit = card.creditLimit || 1;
    const utilization = (totalUsed / creditLimit) * 100;
    const available = creditLimit - totalUsed;

    // Logic to filter commitments for the SELECTED month (Web Parity)
    const filteredCommitments = commitments.filter(c => {
        if (!c.active && c.type !== 'debt') return false;

        const viewMonth = startOfMonth(selectedDate);

        if (c.type === 'subscription') {
            return c.active;
        } else {
            if (!c.startDate || !c.totalMonths) return true;
            const start = startOfMonth(new Date(c.startDate));
            const end = addMonths(start, c.totalMonths);
            return viewMonth >= start && viewMonth < end;
        }
    });

    const monthlyTotal = filteredCommitments.reduce((sum, c) => sum + c.monthlyAmount, 0);

    const handleCommitmentClick = (commit: Commitment) => {
        setSelectedCommitment(commit);
        setIsCommitmentDetailOpen(true);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            onFullyClosed={onFullyClosed}
            title="Detalle de Tarjeta"
        >
            <ScrollView className="space-y-6" showsVerticalScrollIndicator={false}>

                {/* Card Header Info */}
                <View className="items-center py-4">
                    <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="w-16 h-16 rounded-3xl items-center justify-center mb-4 border">
                        <CreditCardIcon size={32} color={colors.textPrimary} />
                    </View>
                    <Text style={{ color: colors.textPrimary }} className="text-2xl font-bold text-center">{card.alias}</Text>
                    <Text style={{ color: colors.textSecondary }} className="font-medium uppercase tracking-widest text-xs mt-1">
                        •••• •••• •••• {card.last4Digits}
                    </Text>
                </View>

                {/* Utilization & Stats */}
                <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="rounded-3xl p-6 border mb-6">
                    <View className="flex-row justify-between items-end mb-3">
                        <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest">Utilización de Crédito</Text>
                        <Text className={`text-lg font-black ${utilization > 80 ? 'text-rose-500' : utilization > 50 ? 'text-amber-500' : 'text-emerald-400'}`}>
                            {utilization.toFixed(1)}%
                        </Text>
                    </View>

                    <View style={{ backgroundColor: colors.background }} className="h-2 w-full rounded-full overflow-hidden mb-6">
                        <View
                            style={{ width: `${Math.min(utilization, 100)}%` }}
                            className={`h-full rounded-full ${utilization > 80 ? 'bg-rose-500' : utilization > 50 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        />
                    </View>

                    <View style={{ backgroundColor: colors.background, borderColor: colors.border }} className="flex-row justify-between p-4 rounded-2xl mb-4 border">
                        <View>
                            <Text style={{ color: colors.textMuted }} className="text-[8px] font-bold uppercase tracking-widest mb-1">Disponible</Text>
                            <Text className="text-lg font-bold text-emerald-400">{isGhostMode ? '••••' : formatCurrency(available)}</Text>
                        </View>
                        <View className="items-end">
                            <Text style={{ color: colors.textMuted }} className="text-[8px] font-bold uppercase tracking-widest mb-1">Límite Total</Text>
                            <Text style={{ color: colors.textPrimary }} className="text-lg font-bold">{isGhostMode ? '••••' : formatCurrency(creditLimit)}</Text>
                        </View>
                    </View>

                    <View className="flex-row justify-between pt-2">
                        <View>
                            <Text style={{ color: colors.textMuted }} className="text-[8px] font-bold uppercase tracking-widest mb-1">Corte / Pago</Text>
                            <Text style={{ color: colors.textPrimary }} className="font-bold text-sm">{card.cutoffDay} / {card.paymentDueDay}</Text>
                        </View>
                        <View className="items-end">
                            <Text style={{ color: colors.textMuted }} className="text-[8px] font-bold uppercase tracking-widest mb-1">Vence / Tasa</Text>
                            <Text style={{ color: colors.textPrimary }} className="font-bold text-sm">
                                {card.expiryDate || '--/--'} • {card.interestRate ? `${card.interestRate}%` : '--'}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Month Navigation & Projected List */}
                <View>
                    <View className="flex-row justify-between items-center mb-6 px-2">
                        <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest">Gastos Proyectados</Text>

                        <View style={{ backgroundColor: colors.surface }} className="flex-row items-center rounded-full px-2 py-1 gap-2">
                            <TouchableOpacity
                                style={{ backgroundColor: colors.background }}
                                className="p-1 h-8 w-8 items-center justify-center rounded-full"
                                onPress={() => setSelectedDate(subMonths(selectedDate, 1))}
                            >
                                <ChevronLeftIcon size={16} color={colors.textPrimary} />
                            </TouchableOpacity>
                            <Text style={{ color: colors.textPrimary }} className="font-bold text-[10px] min-w-[90px] text-center uppercase">
                                {format(selectedDate, 'MMMM yyyy', { locale: es })}
                            </Text>
                            <TouchableOpacity
                                style={{ backgroundColor: colors.background }}
                                className="p-1 h-8 w-8 items-center justify-center rounded-full"
                                onPress={() => setSelectedDate(addMonths(selectedDate, 1))}
                            >
                                <ChevronRightIcon size={16} color={colors.textPrimary} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Projected Payment for the month */}
                    <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="p-4 rounded-2xl mb-4 flex-row justify-between items-center border">
                        <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest">Pago Proyectado ({format(selectedDate, 'MMM', { locale: es })})</Text>
                        <Text style={{ color: colors.textPrimary }} className="text-lg font-black">{isGhostMode ? '••••' : formatCurrency(monthlyTotal)}</Text>
                    </View>

                    {(() => {
                        if (filteredCommitments.length === 0) {
                            return (
                                <View style={{ backgroundColor: colors.surface, borderStyle: 'dashed', borderColor: colors.border }} className="py-10 rounded-3xl items-center border">
                                    <Text style={{ color: colors.textMuted }} className="text-[11px] font-medium">No hay cargos proyectados para este mes</Text>
                                </View>
                            );
                        }

                        const displayedCommitments = showAllCardCommitments ? filteredCommitments : filteredCommitments.slice(0, 3);

                        return (
                            <View className="gap-3">
                                {displayedCommitments.map(commit => (
                                    <CommitmentItem
                                        key={commit.id}
                                        commitment={commit}
                                        onClick={() => handleCommitmentClick(commit)}
                                    />
                                ))}
                                {filteredCommitments.length > 3 && (
                                    <TouchableOpacity
                                        onPress={() => {
                                            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                                            setShowAllCardCommitments(!showAllCardCommitments);
                                        }}
                                        className="py-2 items-center justify-center mt-1"
                                    >
                                        <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest">
                                            {showAllCardCommitments ? 'Ver menos' : `Ver ${filteredCommitments.length - 3} más`}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        );
                    })()}
                </View>

                {/* Level 1: Primary Actions (Gasto / Suscripción) */}
                <View className="flex-row gap-3 mt-8">
                    <TouchableOpacity
                        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                        className="flex-1 flex-row items-center justify-center h-14 rounded-2xl border gap-2"
                        onPress={() => onAddCommitment?.(card.id)}
                    >
                        {commitments.filter(c => c.type === 'debt').length >= PLAN_LIMITS[currentPlan].maxDeudas ? (
                            <LockIcon size={16} color={colors.textMuted} />
                        ) : (
                            <PlusIcon size={16} color="#3B82F6" />
                        )}
                        <Text style={{ color: colors.textPrimary }} className="font-bold text-xs uppercase tracking-widest">Gasto</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                        className="flex-1 flex-row items-center justify-center h-14 rounded-2xl border gap-2"
                        onPress={() => onAddSubscription?.(card.id)}
                    >
                        {commitments.filter(c => c.type === 'subscription').length >= PLAN_LIMITS[currentPlan].maxSuscripciones ? (
                            <LockIcon size={16} color={colors.textMuted} />
                        ) : (
                            <PlusIcon size={16} color="#10B981" />
                        )}
                        <Text style={{ color: colors.textPrimary }} className="font-bold text-xs uppercase tracking-widest">Suscripción</Text>
                    </TouchableOpacity>
                </View>

                {/* Level 2: Edit Action */}
                <TouchableOpacity
                    style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                    className="flex-row items-center justify-center h-14 rounded-2xl border gap-2 mt-3"
                    onPress={() => onEdit(card)}
                >
                    <EditIcon size={18} color={colors.textPrimary} />
                    <Text style={{ color: colors.textPrimary }} className="font-bold text-xs uppercase tracking-widest">Editar Tarjeta</Text>
                </TouchableOpacity>

                {/* Level 3: Delete Action */}
                <TouchableOpacity
                    className="flex-row items-center justify-center h-14 bg-rose-500/10 rounded-2xl border border-rose-500/20 gap-2 mt-3"
                    onPress={() => {
                        Alert.alert(
                            "Eliminar Tarjeta",
                            "¿Estás seguro? Esta acción eliminará la tarjeta del sistema.",
                            [
                                { text: "Cancelar", style: "cancel" },
                                { text: "Eliminar", style: "destructive", onPress: () => { onDelete(card.id); onClose(); } }
                            ]
                        );
                    }}
                >
                    <TrashIcon size={18} color="#F43F5E" />
                    <Text className="text-rose-500 font-bold text-xs uppercase tracking-widest">Eliminar Tarjeta</Text>
                </TouchableOpacity>

                <View className="h-10" />

            </ScrollView>

            {/* Nested Commitment Detail Modal */}
            <CommitmentDetailModal
                isOpen={isCommitmentDetailOpen}
                onClose={() => setIsCommitmentDetailOpen(false)}
                commitment={selectedCommitment}
                card={card || undefined}
                onEdit={() => {
                    if (selectedCommitment && onEditCommitment) {
                        setIsCommitmentDetailOpen(false);
                        onClose(); // Close the card detail as well to show the edit form
                        onEditCommitment(selectedCommitment);
                    }
                }}
                onDelete={() => {
                    // Logic to handle delete if needed
                    console.log('Delete commitment from card detail', selectedCommitment?.id);
                }}
            />
        </Modal>
    );
}
