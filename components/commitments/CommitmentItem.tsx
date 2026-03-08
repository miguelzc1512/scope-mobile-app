import * as React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { CreditCard as CardIcon, Pencil, Trash2, Users, ChevronRight } from 'lucide-react-native';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency } from '../../utils/currency';
import type { Commitment, CreditCard } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { COLOR_DEFINITIONS } from '../cards/HolographicCard';

interface CommitmentItemProps {
    commitment: Commitment;
    card?: CreditCard;
    onClick?: () => void;
    onEdit?: () => void;
    onDelete?: () => void;
}

const getContrastColor = (hexcolor: string) => {
    if (!hexcolor || hexcolor === 'transparent') return '#FFFFFF';
    const r = parseInt(hexcolor.slice(1, 3), 16);
    const g = parseInt(hexcolor.slice(3, 5), 16);
    const b = parseInt(hexcolor.slice(5, 7), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? '#000000' : '#FFFFFF';
};

export function CommitmentItem({ commitment, card, onClick, onEdit, onDelete }: CommitmentItemProps) {
    const { colors, isDark } = useTheme();
    const now = new Date();
    const start = new Date(commitment.startDate);

    const diffMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    const paymentsMade = Math.min(Math.max(diffMonths, 0), commitment.totalMonths || 1);
    const progress = commitment.totalMonths ? (paymentsMade / commitment.totalMonths) * 100 : 0;

    const remainingMonths = commitment.totalMonths ? (commitment.totalMonths - paymentsMade) : 0;

    const endsDate = new Date(start);
    if (commitment.totalMonths) {
        endsDate.setMonth(endsDate.getMonth() + commitment.totalMonths);
    }

    const isShared = commitment.isShared || commitment.source === 'hub';

    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={onClick}
            className="flex-row items-center justify-between p-5 mb-3 bg-surface rounded-[24px] relative overflow-hidden border border-border"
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
                    <Text style={{ color: colors.textSecondary }} className="text-[9px] font-extrabold uppercase">THE HUB</Text>
                </View>
            )}

            {/* Left Column: Name & Category Info */}
            <View className="flex-1 pr-3">
                <Text style={{ color: colors.textPrimary }} className="font-bold text-[17px] mb-0.5" numberOfLines={1}>
                    {commitment.name}
                </Text>
                {commitment.type === 'subscription' ? (
                    <Text style={{ color: colors.textSecondary }} className="text-xs font-medium">Suscripción Fija</Text>
                ) : isShared ? (
                    <Text className="text-xs text-emerald-500 font-bold uppercase tracking-widest" style={{ fontSize: 9 }}>Gasto Compartido</Text>
                ) : (
                    <View className="flex-row items-center">
                        <Text style={{ color: colors.textSecondary }} className="text-xs" numberOfLines={1}>
                            {remainingMonths} meses restantes
                        </Text>
                    </View>
                )}
            </View>

            {/* Right Column: Amount & Details Indicator */}
            <View className="flex-row items-center">
                <View className="items-end mr-3">
                    <Text style={{ color: colors.textPrimary }} className="font-bold text-lg">
                        {formatCurrency(commitment.monthlyAmount)}
                    </Text>

                    {!isShared && commitment.type !== 'subscription' && (
                        <View className="mt-1.5 h-1 w-14 bg-surface-hover rounded-full overflow-hidden">
                            <View
                                className="h-full bg-primary"
                                style={{ width: `${progress}%`, opacity: 0.8 }}
                            />
                        </View>
                    )}
                </View>
                <ChevronRight size={16} color={colors.border} />
            </View>

        </TouchableOpacity>
    );
}
