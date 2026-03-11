import * as React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { CreditCard as CardIcon, Calendar, Trash2, Pencil, CheckCircle2, AlertCircle, Zap } from 'lucide-react-native';
import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency } from '../../utils/currency';
import type { Commitment, CreditCard } from '../../types';
import { COLOR_DEFINITIONS } from '../cards/HolographicCard';
import { useAppStore } from '../../store/appStore';
import { Swipeable } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';

interface CommitmentDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    commitment: Commitment | null;
    card?: CreditCard;
    onEdit: (commitment: Commitment) => void;
    onDelete: (id: string) => void;
    referenceDate?: Date | string;
}

const getContrastColor = (hexcolor: string) => {
    if (!hexcolor || hexcolor === 'transparent') return '#FFFFFF';
    const r = parseInt(hexcolor.slice(1, 3), 16);
    const g = parseInt(hexcolor.slice(3, 5), 16);
    const b = parseInt(hexcolor.slice(5, 7), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? '#000000' : '#FFFFFF';
};

export function CommitmentDetailModal({ isOpen, onClose, commitment, card, onEdit, onDelete, referenceDate }: CommitmentDetailModalProps) {
    const { colors, isDark } = useTheme();
    const { removeExtraPayment, groups } = useAppStore();
    if (!commitment) return null;

    const start = new Date(commitment.startDate);
    const parsedRef = typeof referenceDate === 'string' ? parseISO(referenceDate) : referenceDate;
    const now = isValid(parsedRef) ? (parsedRef as Date) : new Date();

    // Calculation logic
    const diffMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    const paymentsMade = Math.min(Math.max(diffMonths, 0), commitment.totalMonths || 1);
    const progress = commitment.totalMonths ? (paymentsMade / commitment.totalMonths) * 100 : 0;
    const remaining = commitment.totalMonths ? commitment.totalMonths - paymentsMade : 0;

    // Calculate total amount if it's a debt with months
    const totalAmount = commitment.type === 'debt' && commitment.totalMonths
        ? commitment.monthlyAmount * commitment.totalMonths
        : commitment.totalAmount || 0;

    const endsDate = new Date(start);
    if (commitment.totalMonths) {
        // Last payment month is start + (total - 1)
        endsDate.setMonth(endsDate.getMonth() + (commitment.totalMonths - 1));
    }

    const totalExtra = (commitment.paymentHistory || []).reduce((sum, p) => sum + p.amount, 0);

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
                    <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="w-16 h-16 rounded-3xl items-center justify-center mb-4 border">
                        {commitment.type === 'subscription' ? (
                            <Calendar size={32} color={colors.textPrimary} />
                        ) : (
                            <CardIcon size={32} color={colors.textPrimary} />
                        )}
                    </View>
                    <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="text-2xl font-bold text-center">{commitment.name}</Text>
                    <Text style={{ color: isDark ? colors.textSecondary : '#000000' }} className="font-medium uppercase tracking-widest text-xs mt-1 text-center">
                        {commitment.type === 'subscription' ? 'Suscripción Mensual' : 'Meses sin Intereses'}
                        {(commitment.isShared || commitment.source === 'hub') ? ` • ${commitment.groupName || groups?.find(g => g.id === commitment.groupId)?.name || 'THE HUB'}` : ''}
                    </Text>
                </View>

                {/* Amount Highlight */}
                <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="rounded-3xl p-6 border">
                    <View className="flex-row justify-between items-center mb-6">
                        <View>
                            <Text style={{ color: isDark ? colors.textSecondary : '#000000' }} className="text-xs font-bold uppercase tracking-widest mb-1">Pago Mensual</Text>
                            <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="text-4xl font-bold">
                                ${commitment.monthlyAmount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                            </Text>
                        </View>
                        {commitment.active ? (
                            <View className="bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                                <Text className="text-emerald-500 text-[10px] font-bold">ACTIVO</Text>
                            </View>
                        ) : (
                            <View style={{ backgroundColor: colors.surfaceHover }} className="px-3 py-1 rounded-full">
                                <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold">PAUSADO</Text>
                            </View>
                        )}
                    </View>

                    {commitment.type === 'debt' && (
                        <>
                            <View className="flex-row justify-between items-baseline mb-2">
                                <Text style={{ color: colors.textSecondary }} className="text-xs font-bold uppercase tracking-widest">Monto Total</Text>
                                <View className="flex-row items-center gap-2">
                                    {totalExtra > 0 && (
                                        <Text className="text-emerald-500 text-[10px] font-black mr-1">
                                            (- {formatCurrency(totalExtra)})
                                        </Text>
                                    )}
                                    <Text style={{ color: colors.textPrimary }} className="text-sm font-black">
                                        {formatCurrency(totalAmount)}
                                    </Text>
                                </View>
                            </View>
                            <View style={{ backgroundColor: colors.surfaceHover }} className="h-2 rounded-full overflow-hidden mb-3">
                                <View style={{ width: `${progress}%`, backgroundColor: colors.textPrimary }} className="h-full" />
                            </View>
                            <View className="flex-row justify-between">
                                <Text style={{ color: colors.textMuted }} className="text-[10px] font-bold uppercase">Progreso: {Math.round(progress)}%</Text>
                                <Text style={{ color: colors.textMuted }} className="text-[10px] font-bold uppercase">Restan {remaining} meses</Text>
                            </View>
                        </>
                    )}
                </View>

                {/* Details Grid */}
                <View className="flex-row flex-wrap">
                    <View className="w-1/2 p-2">
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="p-4 rounded-2xl border">
                            <Text style={{ color: isDark ? colors.textSecondary : '#000000' }} className="text-[10px] font-bold uppercase mb-1">Iniciado</Text>
                            <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="text-sm font-bold">
                                {format(start, "dd MMM yyyy", { locale: es })}
                            </Text>
                        </View>
                    </View>
                    <View className="w-1/2 p-2">
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="p-4 rounded-2xl border">
                            <Text style={{ color: isDark ? colors.textSecondary : '#000000' }} className="text-[10px] font-bold uppercase mb-1">Finaliza</Text>
                            <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="text-sm font-bold">
                                {commitment.type === 'subscription' ? '---' : format(endsDate, "dd MMM yyyy", { locale: es })}
                            </Text>
                        </View>
                    </View>
                    <View className="w-full p-2">
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="p-4 rounded-2xl border flex-row items-center justify-between">
                            <View className="flex-1">
                                <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold uppercase mb-1">Método de Pago</Text>
                                <View className="flex-row items-center gap-2">
                                    <View
                                        style={{
                                            backgroundColor: card ? (COLOR_DEFINITIONS[card.color]?.colors[0] || colors.surfaceHover) : colors.surfaceHover
                                        }}
                                        className="p-1.5 rounded-lg"
                                    >
                                        <CardIcon size={14} color={card ? getContrastColor(COLOR_DEFINITIONS[card.color]?.colors[0] || "#FFFFFF") : colors.textMuted} />
                                    </View>
                                    <Text style={{ color: card ? colors.textPrimary : colors.textMuted }} className="text-sm font-bold">
                                        {card ? `${card.alias} •• ${card?.last4Digits}` : 'Sin tarjeta vinculada'}
                                    </Text>
                                </View>
                            </View>
                            {card && (
                                <View style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }} className="px-2 py-1 rounded-md border">
                                    <Text style={{ color: colors.textMuted }} className="text-[10px] font-black uppercase tracking-widest">{card.icon}</Text>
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

                {/* Extra Payment History */}
                {commitment.paymentHistory && commitment.paymentHistory.length > 0 && (
                    <View className="mt-6">
                        <Text style={{ color: isDark ? colors.textSecondary : '#000000' }} className="text-xs font-bold uppercase tracking-widest mb-3 px-2">Historial de Pagos Extra</Text>
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="rounded-2xl border overflow-hidden">
                            {commitment.paymentHistory.map((payment, index) => (
                                <Swipeable
                                    key={payment.id}
                                    renderRightActions={() => (
                                        <TouchableOpacity
                                            onPress={() => {
                                                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                                                Alert.alert(
                                                    "Borrar Pago Extra",
                                                    `¿Deseas borrar este pago extra de ${formatCurrency(payment.amount)}?`,
                                                    [
                                                        { text: "Cancelar", style: "cancel" },
                                                        {
                                                            text: "Borrar",
                                                            style: "destructive",
                                                            onPress: () => {
                                                                removeExtraPayment(commitment.id!, payment.id);
                                                                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                                                            }
                                                        }
                                                    ]
                                                );
                                            }}
                                            className="bg-red-500 justify-center items-center w-20"
                                        >
                                            <Trash2 color="white" size={20} />
                                        </TouchableOpacity>
                                    )}
                                >
                                    <View style={{ borderTopWidth: index === 0 ? 0 : 1, borderTopColor: colors.border }} className="p-4 flex-row justify-between items-center bg-surface">
                                        <View>
                                            <Text style={{ color: isDark ? '#10B981' : '#059669' }} className="font-bold text-sm">+{formatCurrency(payment.amount)}</Text>
                                            <Text style={{ color: colors.textSecondary }} className="text-[10px]">{format(typeof payment.date === 'string' ? parseISO(payment.date) : payment.date, "dd MMM yyyy", { locale: es })}</Text>
                                        </View>
                                        <View className="bg-emerald-500/10 px-2.5 py-1 rounded-lg flex-row items-center">
                                            <Zap size={10} color="#10B981" style={{ marginRight: 4 }} />
                                            <Text className="text-emerald-500 text-[9px] font-black uppercase">Aplicado</Text>
                                        </View>
                                    </View>
                                </Swipeable>
                            ))}
                        </View>
                    </View>
                )}

                {/* Footer Actions */}
                <View className="flex-row gap-4 mt-4 pb-6">
                    <TouchableOpacity
                        onPress={() => {
                            if (commitment.source === 'hub') {
                                Alert.alert(
                                    "Gasto Sincronizado",
                                    "Este compromiso viene de 'The Hub'. Para borrarlo, debes hacerlo desde el grupo correspondiente.",
                                    [{ text: "Entendido" }]
                                );
                            } else {
                                handleDelete();
                            }
                        }}
                        style={{ opacity: commitment.source === 'hub' ? 0.5 : 1 }}
                        className="h-14 w-14 bg-red-500/10 border border-red-500/20 rounded-2xl items-center justify-center"
                    >
                        <Trash2 size={24} color="#EF4444" />
                    </TouchableOpacity>
                    <Button
                        variant="secondary"
                        style={{ backgroundColor: colors.surface, opacity: commitment.source === 'hub' ? 0.5 : 1 }}
                        className="flex-1 h-14"
                        label="Editar"
                        onPress={() => {
                            if (commitment.source === 'hub') {
                                Alert.alert(
                                    "Gasto Sincronizado",
                                    "Este compromiso viene de 'The Hub'. Para editarlo, debes hacerlo desde el grupo correspondiente.",
                                    [{ text: "Entendido" }]
                                );
                            } else {
                                onEdit(commitment);
                            }
                        }}
                    >
                        <Pencil size={20} color={isDark ? colors.textPrimary : '#000000'} style={{ marginRight: 8 }} />
                        <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="font-bold">Editar</Text>
                    </Button>
                </View>
            </ScrollView>
        </Modal>
    );
}
