import * as React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { CreditCard as CardIcon, Calendar, Trash2, Pencil, CheckCircle2, AlertCircle } from 'lucide-react-native';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Commitment, CreditCard } from '../../types';

interface CommitmentDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    commitment: Commitment | null;
    card?: CreditCard;
    onEdit: (commitment: Commitment) => void;
    onDelete: (id: string) => void;
}

export function CommitmentDetailModal({ isOpen, onClose, commitment, card, onEdit, onDelete }: CommitmentDetailModalProps) {
    if (!commitment) return null;

    const start = new Date(commitment.startDate);
    const now = new Date();

    // Calculation logic
    const diffMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    const paymentsMade = Math.min(Math.max(diffMonths, 0), commitment.totalMonths || 1);
    const progress = commitment.totalMonths ? (paymentsMade / commitment.totalMonths) * 100 : 0;
    const remaining = commitment.totalMonths ? commitment.totalMonths - paymentsMade : 0;

    const endsDate = new Date(start);
    if (commitment.totalMonths) {
        endsDate.setMonth(endsDate.getMonth() + commitment.totalMonths);
    }

    const handleDelete = () => {
        Alert.alert(
            "Eliminar Compromiso",
            "¿Estás seguro de que deseas eliminar este gasto? Esta acción no se puede deshacer.",
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Eliminar",
                    style: "destructive",
                    onPress: () => {
                        if (commitment.id) {
                            onDelete(commitment.id);
                        }
                        onClose();
                    }
                }
            ]
        );
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Detalle de Pago">
            <ScrollView className="space-y-6" showsVerticalScrollIndicator={false}>

                {/* Header Info */}
                <View className="items-center py-4">
                    <View className="bg-zinc-900 w-16 h-16 rounded-3xl items-center justify-center mb-4 border border-zinc-800">
                        {commitment.type === 'subscription' ? (
                            <Calendar size={32} color="#E0E0E0" />
                        ) : (
                            <CardIcon size={32} color="#E0E0E0" />
                        )}
                    </View>
                    <Text className="text-2xl font-bold text-white text-center">{commitment.name}</Text>
                    <Text className="text-zinc-500 font-medium uppercase tracking-widest text-xs mt-1">
                        {commitment.type === 'subscription' ? 'Suscripción Mensual' : 'Meses sin Intereses'}
                    </Text>
                </View>

                {/* Amount Highlight */}
                <View className="bg-[#1A1A1A] rounded-3xl p-6 border border-zinc-800">
                    <View className="flex-row justify-between items-center mb-6">
                        <View>
                            <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-1">Pago Mensual</Text>
                            <Text className="text-4xl font-bold text-white">
                                ${commitment.monthlyAmount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                            </Text>
                        </View>
                        {commitment.active ? (
                            <View className="bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                                <Text className="text-emerald-500 text-[10px] font-bold">ACTIVO</Text>
                            </View>
                        ) : (
                            <View className="bg-zinc-800 px-3 py-1 rounded-full">
                                <Text className="text-zinc-500 text-[10px] font-bold">PAUSADO</Text>
                            </View>
                        )}
                    </View>

                    {commitment.type === 'debt' && (
                        <>
                            <View className="h-2 bg-zinc-800 rounded-full overflow-hidden mb-3">
                                <View style={{ width: `${progress}%` }} className="h-full bg-white" />
                            </View>
                            <View className="flex-row justify-between">
                                <Text className="text-zinc-500 text-[10px] font-bold uppercase">Progreso: {Math.round(progress)}%</Text>
                                <Text className="text-zinc-500 text-[10px] font-bold uppercase">Restan {remaining} meses</Text>
                            </View>
                        </>
                    )}
                </View>

                {/* Details Grid */}
                <View className="flex-row flex-wrap">
                    <View className="w-1/2 p-2">
                        <View className="bg-zinc-900/50 p-4 rounded-2xl border border-zinc-800">
                            <Text className="text-zinc-500 text-[10px] font-bold uppercase mb-1">Iniciado</Text>
                            <Text className="text-white text-sm font-bold">
                                {format(start, "dd MMM yyyy", { locale: es })}
                            </Text>
                        </View>
                    </View>
                    <View className="w-1/2 p-2">
                        <View className="bg-zinc-900/50 p-4 rounded-2xl border border-zinc-800">
                            <Text className="text-zinc-500 text-[10px] font-bold uppercase mb-1">Finaliza</Text>
                            <Text className="text-white text-sm font-bold">
                                {commitment.type === 'subscription' ? '---' : format(endsDate, "dd MMM yyyy", { locale: es })}
                            </Text>
                        </View>
                    </View>
                    <View className="w-full p-2">
                        <View className="bg-zinc-900/50 p-4 rounded-2xl border border-zinc-800 flex-row items-center justify-between">
                            <View className="flex-1">
                                <Text className="text-zinc-500 text-[10px] font-bold uppercase mb-1">Método de Pago</Text>
                                <View className="flex-row items-center gap-2">
                                    <View className="bg-zinc-800 p-1.5 rounded-lg">
                                        <CardIcon size={14} color={card ? '#E0E0E0' : '#666'} />
                                    </View>
                                    <Text className={`text-sm font-bold ${card ? 'text-white' : 'text-zinc-600'}`}>
                                        {card ? `${card.alias} •• ${card?.last4Digits}` : 'Sin tarjeta vinculada'}
                                    </Text>
                                </View>
                            </View>
                            {card && (
                                <View className="bg-white/5 px-2 py-1 rounded-md border border-white/10">
                                    <Text className="text-[10px] text-zinc-400 font-black uppercase tracking-widest">{card.icon}</Text>
                                </View>
                            )}
                        </View>
                    </View>
                </View>

                {/* Advisory / Status */}
                <View className="bg-blue-500/10 p-4 rounded-2xl border border-blue-500/20 flex-row items-center">
                    <AlertCircle size={20} color="#3B82F6" style={{ marginRight: 12 }} />
                    <Text className="text-blue-400 text-xs flex-1">
                        {commitment.type === 'subscription'
                            ? 'Este gasto es recurrente y se descuenta de tu saldo libre cada mes.'
                            : `Has pagado ${paymentsMade} de ${commitment.totalMonths} mensualidades.`}
                    </Text>
                </View>

                {/* Footer Actions */}
                <View className="flex-row gap-4 mt-4 pb-6">
                    <TouchableOpacity
                        onPress={handleDelete}
                        className="h-14 w-14 bg-red-500/10 border border-red-500/20 rounded-2xl items-center justify-center"
                    >
                        <Trash2 size={24} color="#EF4444" />
                    </TouchableOpacity>
                    <Button
                        variant="secondary"
                        className="flex-1 h-14 bg-[#2D2D2D]"
                        label="Editar"
                        onPress={() => onEdit(commitment)}
                    >
                        <Pencil size={20} color="#E0E0E0" style={{ marginRight: 8 }} />
                        <Text className="text-[#E0E0E0] font-bold">Editar</Text>
                    </Button>
                </View>
            </ScrollView>
        </Modal>
    );
}
