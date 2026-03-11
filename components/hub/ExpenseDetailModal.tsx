import * as React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { Receipt, Users, Calendar, Banknote, Edit3, Trash2, CreditCard } from 'lucide-react-native';
import { Modal } from '../ui/Modal';
import { LiquidGlass } from '../ui/LiquidGlass';
import { formatCurrency } from '../../utils/currency';
import { useTheme } from '../../context/ThemeContext';

interface ExpenseDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    expense: any | null;
    currentUserId?: string;
    members?: { id: string; name: string }[];
    onEdit?: (expense: any) => void;
    onDelete?: (expense: any) => void;
}

export function ExpenseDetailModal({ isOpen, onClose, expense, currentUserId, members = [], onEdit, onDelete }: ExpenseDetailModalProps) {
    const { isDark } = useTheme();
    if (!expense) return null;

    // El creador es quien pagó el gasto (comparado con el UID real del usuario actual)
    const isCreator = !!currentUserId && expense.paidById === currentUserId;

    // Formatear la fecha real del gasto
    const formattedDate = React.useMemo(() => {
        if (!expense.date) return 'Sin fecha';
        try {
            const d = new Date(expense.date);
            return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
        } catch {
            return expense.date;
        }
    }, [expense.date]);

    // Splits reales
    const splits: Record<string, number> = expense.splits || {};
    const hasSplits = Object.keys(splits).length > 0;

    const bg = isDark ? '#0A0A0A' : '#FFFFFF';
    const border = isDark ? '#27272A' : '#E4E4E7';
    const textMain = isDark ? '#F4F4F5' : '#18181B';
    const textMuted = isDark ? '#71717A' : '#A1A1AA';

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Detalle del Gasto"
            description="Información desglosada del movimiento"
        >
            <ScrollView showsVerticalScrollIndicator={false} className="mt-4 pb-12">

                {/* Header Card */}
                <LiquidGlass
                    intensity={20}
                    className="p-6 rounded-[32px] mb-6 items-center"
                    style={{ backgroundColor: isDark ? 'rgba(10,10,10,0.6)' : 'rgba(244,244,245,0.8)', borderWidth: 1, borderColor: border }}
                >
                    <View style={{ backgroundColor: isDark ? '#18181B' : '#F4F4F5', borderColor: border, borderWidth: 1 }} className="w-16 h-16 rounded-full items-center justify-center mb-4">
                        <Receipt color={isDark ? '#A1A1AA' : '#71717A'} size={28} />
                    </View>
                    <Text style={{ color: textMain }} className="text-2xl font-black text-center tracking-tight mb-2 uppercase">
                        {expense.name}
                    </Text>
                    <Text style={{ color: textMuted }} className="text-xs font-bold uppercase tracking-[2px]">
                        {expense.duration || 'PAGO ÚNICO'}
                    </Text>
                </LiquidGlass>

                {/* Total */}
                <View className="mb-8 items-center">
                    <Text style={{ color: textMuted }} className="font-black text-[10px] uppercase tracking-[3px] mb-2">
                        Total Pagado
                    </Text>
                    <Text style={{ color: textMain }} className="text-5xl font-black tracking-tighter mb-1">
                        {formatCurrency(expense.totalPaid)}
                    </Text>
                    <View style={{ backgroundColor: isDark ? 'rgba(10,10,10,0.8)' : 'rgba(244,244,245,0.9)', borderColor: border, borderWidth: 1 }} className="flex-row items-center mt-3 px-4 py-2 rounded-2xl">
                        <Banknote color={textMuted} size={14} style={{ marginRight: 6 }} />
                        <Text style={{ color: textMuted }} className="font-bold text-xs">
                            Pagado por <Text style={{ color: textMain }}>{expense.paidBy || 'Desconocido'}</Text>
                        </Text>
                    </View>
                </View>

                {/* Info Grid */}
                <View className="flex-row gap-4 mb-6">
                    <View style={{ backgroundColor: bg, borderColor: border, borderWidth: 1, flex: 1 }} className="rounded-[28px] p-5">
                        <Calendar color={textMuted} size={18} style={{ marginBottom: 10 }} />
                        <Text style={{ color: textMuted }} className="font-black text-[9px] uppercase tracking-[2px] mb-1">Fecha</Text>
                        <Text style={{ color: textMain }} className="font-bold text-sm">{formattedDate}</Text>
                    </View>

                    <View style={{ backgroundColor: bg, borderColor: border, borderWidth: 1, flex: 1 }} className="rounded-[28px] p-5">
                        <Users color={textMuted} size={18} style={{ marginBottom: 10 }} />
                        <Text style={{ color: textMuted }} className="font-black text-[9px] uppercase tracking-[2px] mb-1">División</Text>
                        <Text style={{ color: textMain }} className="font-bold text-sm">{expense.splitMethod || 'Partes Iguales'}</Text>
                    </View>
                </View>


                {/* Desglose de splits */}
                {hasSplits && (
                    <View style={{ backgroundColor: bg, borderColor: border, borderWidth: 1 }} className="rounded-[32px] p-6 mb-8">
                        <View className="flex-row items-center mb-4">
                            <CreditCard color={textMuted} size={14} style={{ marginRight: 6 }} />
                            <Text style={{ color: textMuted }} className="font-black text-[9px] uppercase tracking-[2px]">Desglose por persona</Text>
                        </View>
                        {Object.entries(splits).map(([uid, amt], i) => {
                            const isMe = uid === currentUserId;
                            const isPayer = uid === expense.paidById;
                            const member = members.find(m => m.id === uid);
                            const displayName = isMe ? 'Tú' : (member?.name || 'Miembro');
                            const initial = displayName.charAt(0).toUpperCase();
                            return (
                                <View key={uid} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderTopWidth: i > 0 ? 1 : 0, borderTopColor: border }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: isPayer ? (isDark ? 'rgba(99,102,241,0.2)' : 'rgba(99,102,241,0.1)') : (isDark ? '#18181B' : '#F4F4F5'), borderWidth: 1, borderColor: isPayer ? 'rgba(99,102,241,0.3)' : border, alignItems: 'center', justifyContent: 'center' }}>
                                            <Text style={{ color: isPayer ? '#A5B4FC' : textMuted, fontSize: 11, fontWeight: '800' }}>{initial}</Text>
                                        </View>
                                        <View>
                                            <Text style={{ color: isMe ? textMain : textMuted, fontWeight: '700', fontSize: 13 }}>
                                                {displayName}
                                            </Text>
                                            {isPayer && (
                                                <Text style={{ color: '#A5B4FC', fontSize: 9, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 }}>pagó</Text>
                                            )}
                                        </View>
                                    </View>
                                    <Text style={{ color: isPayer ? '#A5B4FC' : textMain, fontWeight: '800', fontSize: 15 }}>
                                        {formatCurrency(Number(amt) || 0)}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                )}

                {/* Acciones — solo visible para el creador */}
                {isCreator ? (
                    <View className="flex-row gap-4 mb-4">
                        <Pressable
                            onPress={() => { onClose(); onEdit?.(expense); }}
                            style={{ flex: 1, flexDirection: 'row', backgroundColor: isDark ? '#18181B' : '#F4F4F5', borderColor: border, borderWidth: 1, alignItems: 'center', justifyContent: 'center', padding: 18, borderRadius: 24 }}
                            android_ripple={{ color: 'rgba(255,255,255,0.05)' }}
                        >
                            <Edit3 color={textMain} size={17} style={{ marginRight: 8 }} />
                            <Text style={{ color: textMain }} className="font-black text-xs uppercase tracking-widest">Editar</Text>
                        </Pressable>

                        <Pressable
                            onPress={() => onDelete?.(expense)}
                            style={{ flex: 1, flexDirection: 'row', backgroundColor: 'rgba(244,63,94,0.08)', borderColor: 'rgba(244,63,94,0.2)', borderWidth: 1, alignItems: 'center', justifyContent: 'center', padding: 18, borderRadius: 24 }}
                            android_ripple={{ color: 'rgba(244,63,94,0.1)' }}
                        >
                            <Trash2 color="#F43F5E" size={17} style={{ marginRight: 8 }} />
                            <Text className="text-rose-500 font-black text-xs uppercase tracking-widest">Eliminar</Text>
                        </Pressable>
                    </View>
                ) : (
                    <View style={{ backgroundColor: isDark ? 'rgba(39,39,42,0.5)' : 'rgba(244,244,245,0.8)', borderColor: border, borderWidth: 1 }} className="p-5 rounded-[24px] items-center justify-center mb-4">
                        <Text style={{ color: textMuted }} className="text-[10px] font-bold uppercase tracking-widest text-center">
                            Solo <Text style={{ color: textMain }}>{expense.paidBy || 'el creador'}</Text> puede modificar este movimiento
                        </Text>
                    </View>
                )}

                <View className="h-8" />
            </ScrollView>
        </Modal>
    );
}
