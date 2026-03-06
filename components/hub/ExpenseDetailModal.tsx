import * as React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { X, Receipt, Users, Calendar, Banknote, Edit3, Trash2 } from 'lucide-react-native';
import { Modal } from '../ui/Modal';
import { LiquidGlass } from '../ui/LiquidGlass';
import { formatCurrency } from '../../utils/currency';

interface ExpenseDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    expense: any | null;
    onEdit?: (expense: any) => void;
    onDelete?: (expense: any) => void;
}

export function ExpenseDetailModal({ isOpen, onClose, expense, onEdit, onDelete }: ExpenseDetailModalProps) {
    if (!expense) return null;

    // Validación mock: En producción esto se compararía contra el Auth ID del usuario loggeado.
    const isCreator = expense.paidBy === 'Tú';

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Detalle del Gasto"
            description="Información desglosada del movimiento"
        >
            <ScrollView showsVerticalScrollIndicator={false} className="mt-4 pb-12">

                {/* Header Card (Glass) */}
                <LiquidGlass
                    intensity={20}
                    className="p-6 rounded-[32px] border border-zinc-800/50 mb-6 bg-zinc-900/40 items-center"
                >
                    <View className="w-16 h-16 rounded-full bg-zinc-900 border border-zinc-800 items-center justify-center mb-4">
                        <Receipt color="#A1A1AA" size={28} />
                    </View>
                    <Text className="text-2xl font-black text-white text-center tracking-tight mb-2 uppercase">
                        {expense.name}
                    </Text>
                    <Text className="text-zinc-400 text-xs font-bold uppercase tracking-[2px]">
                        {expense.duration || 'PAGO ÚNICO'}
                    </Text>
                </LiquidGlass>

                {/* Amount Splitting View */}
                <View className="mb-8 items-center">
                    <Text className="text-zinc-500 font-black text-[10px] uppercase tracking-[3px] mb-2">
                        Total Pagado
                    </Text>
                    <Text className="text-5xl font-black text-white tracking-tighter mb-1">
                        {formatCurrency(expense.totalPaid)}
                    </Text>
                    <View className="flex-row items-center mt-3 bg-zinc-900/80 px-4 py-2 rounded-2xl border border-zinc-800">
                        <Banknote color="#52525B" size={14} className="mr-2" />
                        <Text className="text-zinc-400 font-bold text-xs">
                            Pagado por <Text className="text-zinc-100">{expense.paidBy}</Text>
                        </Text>
                    </View>
                </View>

                {/* Info Grid */}
                <View className="flex-row gap-4 mb-6">
                    <View className="flex-1 bg-[#0A0A0A] border border-zinc-900 rounded-[28px] p-5">
                        <Calendar color="#52525B" size={18} className="mb-3" />
                        <Text className="text-zinc-500 font-black text-[9px] uppercase tracking-[2px] mb-1">Fecha</Text>
                        <Text className="text-zinc-100 font-bold text-sm">Hoy, 10:42 AM</Text>
                    </View>

                    <View className="flex-1 bg-[#0A0A0A] border border-zinc-900 rounded-[28px] p-5">
                        <Users color="#52525B" size={18} className="mb-3" />
                        <Text className="text-zinc-500 font-black text-[9px] uppercase tracking-[2px] mb-1">División</Text>
                        <Text className="text-zinc-100 font-bold text-sm">Partes Iguales</Text>
                    </View>
                </View>

                <View className="bg-[#0A0A0A] border border-zinc-900 rounded-[32px] p-6 mb-8">
                    <Text className="text-zinc-500 font-black text-[9px] uppercase tracking-[2px] mb-4">Tu Parte</Text>
                    <View className="flex-row justify-between items-center">
                        <Text className={`text-2xl font-black tracking-tighter ${expense.type === 'owe' ? 'text-rose-500' :
                            expense.type === 'receive' ? 'text-emerald-500' : 'text-zinc-500'
                            }`}>
                            {expense.type === 'paid' ? '—' : (expense.type === 'owe' ? '-' : '+') + formatCurrency(expense.userAmount)}
                        </Text>
                        <Text className="text-zinc-500 font-black text-[10px] uppercase tracking-widest">
                            {expense.type === 'owe' ? 'A PAGAR' : expense.type === 'receive' ? 'TE DEBEN' : 'SIN DEUDA'}
                        </Text>
                    </View>
                </View>

                {/* Actions */}
                {isCreator ? (
                    <View className="flex-row gap-4">
                        <Pressable
                            onPress={() => onEdit?.(expense)}
                            className="flex-1 flex-row bg-zinc-900 items-center justify-center p-5 rounded-[24px] border border-zinc-800 active:opacity-70"
                        >
                            <Edit3 color="#E0E0E0" size={18} className="mr-2" />
                            <Text className="text-white font-black text-xs uppercase tracking-widest">Editar</Text>
                        </Pressable>

                        <Pressable
                            onPress={() => onDelete?.(expense)}
                            className="flex-1 flex-row bg-rose-500/10 items-center justify-center p-5 rounded-[24px] border border-rose-500/20 active:opacity-70"
                        >
                            <Trash2 color="#F43F5E" size={18} className="mr-2" />
                            <Text className="text-rose-500 font-black text-xs uppercase tracking-widest">Eliminar</Text>
                        </Pressable>
                    </View>
                ) : (
                    <View className="bg-zinc-900/50 p-5 rounded-[24px] border border-zinc-800 items-center justify-center">
                        <Text className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest text-center">
                            Solo <Text className="text-zinc-300">{expense.paidBy}</Text> puede modificar este movimiento
                        </Text>
                    </View>
                )}

                <View className="h-10" />
            </ScrollView>
        </Modal>
    );
}

const s = StyleSheet.create({});
