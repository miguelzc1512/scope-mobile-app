import * as React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import {
    CreditCard as CreditCardIcon,
    Trash2 as TrashIcon,
    Edit3 as EditIcon,
    Info as InfoIcon,
    ChevronLeft as ChevronLeftIcon,
    ChevronRight as ChevronRightIcon,
    Plus as PlusIcon
} from 'lucide-react-native';

import { useAppStore } from '../../store/appStore';
import { formatCurrency } from '../../utils/currency';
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
    onAddSubscription
}: CardDetailModalProps) {
    const { isGhostMode } = useAppStore();
    const [selectedDate, setSelectedDate] = React.useState(new Date());

    // State for nested commitment detail
    const [selectedCommitment, setSelectedCommitment] = React.useState<Commitment | null>(null);
    const [isCommitmentDetailOpen, setIsCommitmentDetailOpen] = React.useState(false);

    if (!card) return null;

    const totalUsed = card.used || 0;
    const limit = card.limit || 1;
    const utilization = (totalUsed / limit) * 100;
    const available = limit - totalUsed;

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
        <Modal isOpen={isOpen} onClose={onClose} title="Detalle de Tarjeta">
            <ScrollView className="space-y-6" showsVerticalScrollIndicator={false}>

                {/* Card Header Info */}
                <View className="items-center py-4">
                    <View className="bg-zinc-900 w-16 h-16 rounded-3xl items-center justify-center mb-4 border border-zinc-800">
                        <CreditCardIcon size={32} color="#E0E0E0" />
                    </View>
                    <Text className="text-2xl font-bold text-white text-center">{card.alias}</Text>
                    <Text className="text-zinc-500 font-medium uppercase tracking-widest text-xs mt-1">
                        •••• •••• •••• {card.last4Digits}
                    </Text>
                </View>

                {/* Utilization & Stats */}
                <View className="bg-[#1A1A1A] rounded-3xl p-6 border border-zinc-800 mb-6">
                    <View className="flex-row justify-between items-end mb-3">
                        <Text className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Utilización de Crédito</Text>
                        <Text className={`text-lg font-black ${utilization > 80 ? 'text-rose-500' : utilization > 50 ? 'text-amber-500' : 'text-emerald-400'}`}>
                            {utilization.toFixed(1)}%
                        </Text>
                    </View>

                    <View className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden mb-6">
                        <View
                            style={{ width: `${Math.min(utilization, 100)}%` }}
                            className={`h-full rounded-full ${utilization > 80 ? 'bg-rose-500' : utilization > 50 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        />
                    </View>

                    <View className="flex-row justify-between bg-zinc-900/50 p-4 rounded-2xl mb-4 border border-zinc-800/50">
                        <View>
                            <Text className="text-zinc-500 text-[8px] font-bold uppercase tracking-widest mb-1">Disponible</Text>
                            <Text className="text-lg font-bold text-emerald-400">{isGhostMode ? '••••' : formatCurrency(available)}</Text>
                        </View>
                        <View className="items-end">
                            <Text className="text-zinc-500 text-[8px] font-bold uppercase tracking-widest mb-1">Límite Total</Text>
                            <Text className="text-lg font-bold text-[#E0E0E0]">{isGhostMode ? '••••' : formatCurrency(limit)}</Text>
                        </View>
                    </View>

                    <View className="flex-row justify-between pt-2">
                        <View>
                            <Text className="text-zinc-500 text-[8px] font-bold uppercase tracking-widest mb-1">Corte / Pago</Text>
                            <Text className="text-white font-bold text-sm">{card.cutoffDay} / {card.paymentDueDay}</Text>
                        </View>
                        <View className="items-end">
                            <Text className="text-zinc-500 text-[8px] font-bold uppercase tracking-widest mb-1">Vence / Tasa</Text>
                            <Text className="text-white font-bold text-sm">
                                {card.expiryDate || '--/--'} • {card.interestRate ? `${card.interestRate}%` : '--'}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Month Navigation & Projected List */}
                <View>
                    <View className="flex-row justify-between items-center mb-6 px-2">
                        <Text className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Gastos Proyectados</Text>

                        <View className="flex-row items-center bg-zinc-900 rounded-full px-2 py-1 gap-2">
                            <TouchableOpacity
                                className="p-1 h-8 w-8 items-center justify-center bg-zinc-800 rounded-full"
                                onPress={() => setSelectedDate(subMonths(selectedDate, 1))}
                            >
                                <ChevronLeftIcon size={16} color="#E0E0E0" />
                            </TouchableOpacity>
                            <Text className="text-[#E0E0E0] font-bold text-[10px] min-w-[90px] text-center uppercase">
                                {format(selectedDate, 'MMMM yyyy', { locale: es })}
                            </Text>
                            <TouchableOpacity
                                className="p-1 h-8 w-8 items-center justify-center bg-zinc-800 rounded-full"
                                onPress={() => setSelectedDate(addMonths(selectedDate, 1))}
                            >
                                <ChevronRightIcon size={16} color="#E0E0E0" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Projected Payment for the month */}
                    <View className="bg-zinc-900/50 p-4 rounded-2xl mb-4 flex-row justify-between items-center border border-zinc-800/50">
                        <Text className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Pago Proyectado ({format(selectedDate, 'MMM', { locale: es })})</Text>
                        <Text className="text-lg font-black text-white">{isGhostMode ? '••••' : formatCurrency(monthlyTotal)}</Text>
                    </View>

                    {filteredCommitments.length > 0 ? (
                        <View className="gap-3">
                            {filteredCommitments.map(commit => (
                                <CommitmentItem
                                    key={commit.id}
                                    commitment={commit}
                                    onClick={() => handleCommitmentClick(commit)}
                                />
                            ))}
                        </View>
                    ) : (
                        <View className="bg-zinc-900/30 py-10 rounded-3xl items-center border border-dashed border-zinc-800/50">
                            <Text className="text-zinc-600 text-[11px] font-medium">No hay cargos proyectados para este mes</Text>
                        </View>
                    )}
                </View>

                {/* Level 1: Primary Actions (Gasto / Suscripción) */}
                <View className="flex-row gap-3 mt-8">
                    <TouchableOpacity
                        className="flex-1 flex-row items-center justify-center h-14 bg-zinc-900 rounded-2xl border border-zinc-800 gap-2"
                        onPress={() => onAddCommitment?.(card.id)}
                    >
                        <PlusIcon size={16} color="#3B82F6" />
                        <Text className="text-[#E0E0E0] font-bold text-xs uppercase tracking-widest">Gasto</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        className="flex-1 flex-row items-center justify-center h-14 bg-zinc-900 rounded-2xl border border-zinc-800 gap-2"
                        onPress={() => onAddSubscription?.(card.id)}
                    >
                        <PlusIcon size={16} color="#10B981" />
                        <Text className="text-[#E0E0E0] font-bold text-xs uppercase tracking-widest">Suscripción</Text>
                    </TouchableOpacity>
                </View>

                {/* Level 2: Edit Action */}
                <TouchableOpacity
                    className="flex-row items-center justify-center h-14 bg-zinc-900 rounded-2xl border border-zinc-800 gap-2 mt-3"
                    onPress={() => onEdit(card)}
                >
                    <EditIcon size={18} color="#E0E0E0" />
                    <Text className="text-[#E0E0E0] font-bold text-xs uppercase tracking-widest">Editar Tarjeta</Text>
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
