import * as React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { CreditCard as CardIcon, Pencil, Trash2, Users, ChevronRight } from 'lucide-react-native';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatCurrency } from '../../utils/currency';
import type { Commitment, CreditCard } from '../../types';

interface CommitmentItemProps {
    commitment: Commitment;
    card?: CreditCard;
    onClick?: () => void;
    onEdit?: () => void;
    onDelete?: () => void;
}

export function CommitmentItem({ commitment, card, onClick, onEdit, onDelete }: CommitmentItemProps) {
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
            className="flex-row items-center justify-between p-5 mb-3 bg-[#1A1A1A] rounded-[24px] relative overflow-hidden"
            style={{
                borderWidth: 1,
                borderColor: '#262626',
            }}
        >
            {/* Upper Right Badges */}
            {card && !isShared && (
                <View className="absolute top-0 right-0 bg-[#262626] px-2.5 py-1 rounded-bl-xl flex-row items-center border-l border-b border-[#333]">
                    <CardIcon color="#A1A1AA" size={9} style={{ marginRight: 4 }} />
                    <Text className="text-[9px] font-extrabold text-[#A1A1AA] uppercase">
                        {card.alias} • {card.last4Digits}
                    </Text>
                </View>
            )}

            {isShared && (
                <View className="absolute top-0 right-0 bg-[#27272A] px-2.5 py-1 rounded-bl-xl flex-row items-center border-l border-b border-[#3F3F46]">
                    <Users color="#A1A1AA" size={9} style={{ marginRight: 4 }} />
                    <Text className="text-[9px] font-extrabold text-[#A1A1AA] uppercase">THE HUB</Text>
                </View>
            )}

            {/* Left Column: Name & Category Info */}
            <View className="flex-1 pr-3">
                <Text className="font-bold text-[17px] text-[#E0E0E0] mb-0.5" numberOfLines={1}>
                    {commitment.name}
                </Text>
                {commitment.type === 'subscription' ? (
                    <Text className="text-xs text-zinc-500 font-medium">Suscripción Fija</Text>
                ) : isShared ? (
                    <Text className="text-xs text-emerald-500 font-bold uppercase tracking-widest" style={{ fontSize: 9 }}>Gasto Compartido</Text>
                ) : (
                    <View className="flex-row items-center">
                        <Text className="text-xs text-zinc-500" numberOfLines={1}>
                            {remainingMonths} meses restantes
                        </Text>
                    </View>
                )}
            </View>

            {/* Right Column: Amount & Details Indicator */}
            <View className="flex-row items-center">
                <View className="items-end mr-3">
                    <Text className="font-bold text-lg text-[#E0E0E0]">
                        {formatCurrency(commitment.monthlyAmount)}
                    </Text>

                    {!isShared && commitment.type !== 'subscription' && (
                        <View className="mt-1.5 h-1 w-14 bg-[#262626] rounded-full overflow-hidden">
                            <View
                                className="h-full bg-white opacity-80"
                                style={{ width: `${progress}%` }}
                            />
                        </View>
                    )}
                </View>
                <ChevronRight size={16} color="#444" />
            </View>

        </TouchableOpacity>
    );
}
