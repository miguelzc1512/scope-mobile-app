import * as React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { CreditCard as CardIcon, Pencil, Trash2, Users, ChevronRight } from 'lucide-react-native';
import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency } from '../../utils/currency';
import type { Commitment, CreditCard } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { useAppStore } from '../../store/appStore';
import { COLOR_DEFINITIONS } from '../cards/HolographicCard';

import * as Haptics from 'expo-haptics';

interface CommitmentItemProps {
    commitment: Commitment;
    card?: CreditCard;
    onClick?: () => void;
    onEdit?: () => void;
    onDelete?: () => void;
    referenceDate?: Date | string; // Añadido para mostrar el mes correcto basado en el calendario
}

const getContrastColor = (hexcolor: string) => {
    if (!hexcolor || hexcolor === 'transparent') return '#FFFFFF';
    const r = parseInt(hexcolor.slice(1, 3), 16);
    const g = parseInt(hexcolor.slice(3, 5), 16);
    const b = parseInt(hexcolor.slice(5, 7), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? '#000000' : '#FFFFFF';
};

export function CommitmentItem({ commitment, card, onClick, onEdit, onDelete, referenceDate }: CommitmentItemProps) {
    const { colors, isDark } = useTheme();
    const { groups } = useAppStore();

    // Si pasaron una referenceDate, la usamos como 'now' para calcular el progreso de MSI
    const parsedRef = typeof referenceDate === 'string' ? parseISO(referenceDate) : referenceDate;
    const now = isValid(parsedRef) ? (parsedRef as Date) : new Date();

    const parsedStart = typeof commitment.startDate === 'string'
        ? parseISO(commitment.startDate as string)
        : commitment.startDate;
    const start = isValid(parsedStart) ? (parsedStart as Date) : new Date();

    let diffMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    // Ensure payments logic is strictly based on full months elapsed since purchase month
    const paymentsMade = Math.min(Math.max(diffMonths, 0), commitment.totalMonths || 1);
    const progress = commitment.totalMonths ? (paymentsMade / commitment.totalMonths) * 100 : 0;

    const remainingMonths = commitment.totalMonths ? (commitment.totalMonths - paymentsMade) : 0;

    const endsDate = new Date(start);
    if (commitment.totalMonths) {
        // Last payment month is start + (total - 1)
        endsDate.setMonth(endsDate.getMonth() + (commitment.totalMonths - 1));
    }

    const isShared = commitment.isShared || commitment.source === 'hub';

    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
                Haptics.selectionAsync();
                onClick?.();
            }}
            className="flex-row items-center justify-between p-4 py-5 mb-3 bg-surface rounded-[24px] relative overflow-hidden border border-border"
        >
            {/* Upper Right Badges */}
            {card && !isShared && (
                <View
                    style={{
                        backgroundColor: COLOR_DEFINITIONS[card.color]?.colors[0] || colors.surfaceHover,
                        borderColor: 'transparent'
                    }}
                    className="absolute top-0 right-0 px-4 py-1.5 rounded-bl-2xl flex-row items-center border-l border-b"
                >
                    <CardIcon color={getContrastColor(COLOR_DEFINITIONS[card.color]?.colors[0] || "#FFFFFF")} size={9} style={{ marginRight: 5 }} />
                    <Text style={{ color: getContrastColor(COLOR_DEFINITIONS[card.color]?.colors[0] || "#FFFFFF"), marginRight: 4 }} className="text-[9px] font-black uppercase">
                        {card.alias} • {card.last4Digits}
                    </Text>
                </View>
            )}

            {isShared && (
                <View className="absolute top-0 right-0 bg-surface-hover px-2.5 py-1 rounded-bl-xl flex-row items-center border-l border-b border-border">
                    <Users color={colors.textSecondary} size={9} style={{ marginRight: 4 }} />
                    <Text style={{ color: colors.textSecondary, maxWidth: 120 }} className="text-[9px] font-extrabold uppercase" numberOfLines={1}>
                        {(commitment.groupName || groups?.find(g => g.id === commitment.groupId)?.name) ? `HUB: ${commitment.groupName || groups?.find(g => g.id === commitment.groupId)?.name}`.toUpperCase() : 'THE HUB'}
                    </Text>
                </View>
            )}

            {/* Left Column: Name & Category Info */}
            <View className="flex-1 pr-3 mt-1">
                <View className="flex-row items-center mb-0.5">
                    <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="font-bold text-[17px]" numberOfLines={1}>
                        {commitment.name}
                    </Text>
                    {commitment.paymentHistory && commitment.paymentHistory.length > 0 && (
                        <View className="w-1.5 h-1.5 rounded-full bg-emerald-500 ml-2" />
                    )}
                </View>
                {commitment.type === 'subscription' ? (
                    <Text style={{ color: isDark ? colors.textSecondary : '#000000' }} className="text-xs font-medium">Suscripción Fija</Text>
                ) : isShared ? (
                    <View className="flex-row items-center">
                        <Text className="text-emerald-500 font-bold uppercase tracking-widest" style={{ fontSize: 9 }}>Gasto Compartido</Text>
                        {commitment.totalMonths && commitment.totalMonths > 1 && (
                            <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold ml-2">• Mes {paymentsMade + 1} de {commitment.totalMonths}</Text>
                        )}
                    </View>
                ) : (
                    <View className="flex-row items-center">
                        <Text style={{ color: isDark ? colors.textSecondary : '#000000' }} className="text-xs" numberOfLines={1}>
                            {remainingMonths} meses restantes <Text style={{ color: isDark ? colors.textSecondary : '#000000' }} className="font-bold">• Termina en {format(endsDate, "MMM yy", { locale: es })}</Text>
                        </Text>
                    </View>
                )}
            </View>

            {/* Right Column: Amount & Details Indicator */}
            <View className={`flex-row items-center ${card || isShared ? 'mt-5' : 'mt-0'}`}>
                <View className="items-end mr-3">
                    <Text style={{ color: isDark ? colors.textPrimary : '#000000', marginBottom: 2 }} className="font-bold text-lg">
                        {formatCurrency(commitment.monthlyAmount)}
                    </Text>

                    {!isShared && commitment.type !== 'subscription' && (
                        <View style={{
                            marginTop: 2,
                            height: 4,
                            width: 60,
                            backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                            borderRadius: 2,
                            overflow: 'hidden'
                        }}>
                            <View
                                style={{
                                    height: '100%',
                                    backgroundColor: colors.textPrimary,
                                    width: `${progress || 0}%`,
                                    opacity: 0.8
                                }}
                            />
                        </View>
                    )}
                </View>
                <ChevronRight size={16} color={colors.border} />
            </View>

        </TouchableOpacity>
    );
}
