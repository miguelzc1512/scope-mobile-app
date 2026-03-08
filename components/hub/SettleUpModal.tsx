import * as React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Modal } from '../ui/Modal';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/currency';

interface GroupDebt {
    id: string;
    name: string;
    avatar: string;
    amount: number;
    type?: string;
}

interface SettleUpModalProps {
    isOpen: boolean;
    onClose: () => void;
    groups: GroupDebt[];
}

export function SettleUpModal({ isOpen, onClose, groups }: SettleUpModalProps) {
    const router = useRouter();
    const { colors, isDark } = useTheme();

    const handleGroupPress = (group: GroupDebt) => {
        onClose();
        router.push({
            pathname: `/groups/${group.id}`,
            params: { name: group.name, type: group.type || 'Grupo', avatar: group.avatar }
        });
    };

    // Calculate total
    const total = groups.reduce((sum, g) => sum + g.amount, 0);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Saldo Pendiente">
            {/* Total Summary */}
            <View style={ms.totalRow}>
                <Text style={[ms.totalLabel, { color: isDark ? '#FFFFFF' : '#71717A' }]}>TOTAL PENDIENTE</Text>
                <Text style={ms.totalAmount}>{formatCurrency(total)}</Text>
            </View>

            {/* Group Pills */}
            <View style={ms.list}>
                {groups.map((group) => {
                    const groupAvatar = group.avatar || '#6366f1';
                    const isColor = groupAvatar.startsWith('#');
                    const isLight = isColor && isLightColor(groupAvatar);

                    return (
                        <View key={group.id} style={[
                            ms.pillWrapper,
                            { backgroundColor: colors.surface },
                            !isColor && { borderWidth: 1.5, borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)' }
                        ]}>
                            <TouchableOpacity
                                activeOpacity={0.85}
                                onPress={() => handleGroupPress(group)}
                                style={ms.pillTouchable}
                            >
                                {/* Background Layer moved inside content for better theme handling if needed */}
                                {isColor ? (
                                    <View style={[
                                        StyleSheet.absoluteFill,
                                        { backgroundColor: groupAvatar }
                                    ]} />
                                ) : (
                                    <View style={StyleSheet.absoluteFill}>
                                        <Image source={{ uri: groupAvatar }} style={StyleSheet.absoluteFill} />
                                        <BlurView intensity={20} tint={isDark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
                                        <View style={[ms.overlay, { backgroundColor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.1)' }]} />
                                    </View>
                                )}

                                {/* Content Layer */}
                                <View style={ms.pillContent}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[
                                            ms.groupName,
                                            { color: isLight ? '#000000' : (isColor ? '#FFFFFF' : colors.textPrimary) }
                                        ]} numberOfLines={1}>{group.name}</Text>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                                            <View style={[
                                                ms.typeBadge,
                                                isLight ? { backgroundColor: 'rgba(0,0,0,0.1)' } : { backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.05)' }
                                            ]}>
                                                <Text style={[
                                                    ms.groupType,
                                                    { color: isLight ? '#000000' : (isColor ? '#FFFFFF' : colors.textSecondary) }
                                                ]}>{group.type || 'Grupo'}</Text>
                                            </View>
                                        </View>
                                    </View>
                                    <View style={[
                                        ms.amountBadge,
                                        isLight
                                            ? { backgroundColor: 'rgba(0,0,0,0.15)', borderColor: 'rgba(0,0,0,0.1)' }
                                            : { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }
                                    ]}>
                                        <Text style={[
                                            ms.amountText,
                                            group.amount === 0
                                                ? { color: isLight ? '#000000' : (isColor ? '#FFFFFF' : colors.textPrimary) }
                                                : isLight ? { color: '#000000' } : (isColor ? { color: '#FFFFFF' } : null)
                                        ]}>{formatCurrency(group.amount)}</Text>
                                    </View>
                                </View>
                            </TouchableOpacity>
                        </View>
                    );
                })}
            </View>
            <View style={{ height: 40 }} />
        </Modal>
    );
}

function isLightColor(hex: string | undefined) {
    if (!hex || !hex.startsWith('#')) return false;
    const color = hex.replace('#', '');
    const r = parseInt(color.slice(0, 2), 16);
    const g = parseInt(color.slice(2, 4), 16);
    const b = parseInt(color.slice(4, 6), 16);
    const hsp = Math.sqrt(0.299 * (r * r) + 0.587 * (g * g) + 0.114 * (b * b));
    return hsp > 150;
}

const ms = StyleSheet.create({
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        marginBottom: 8,
    },
    totalLabel: {
        color: '#71717A',
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 2,
    },
    totalAmount: {
        color: '#FB7185',
        fontSize: 20,
        fontWeight: '900',
        letterSpacing: -0.5,
    },
    list: {
        gap: 16,
        paddingTop: 12,
        paddingHorizontal: 4,
    },
    pillWrapper: {
        width: '100%',
        minHeight: 88,
        borderRadius: 44,
        overflow: 'hidden',
        backgroundColor: '#1A1A1A',
    },
    pillTouchable: {
        flex: 1,
        minHeight: 88,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    pillContent: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 32,
        paddingVertical: 20,
    },
    typeBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 20,
        marginRight: 8,
    },
    amountBadge: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
    },
    amountText: {
        color: '#FB7185',
        fontSize: 14,
        fontWeight: '900',
        letterSpacing: -0.5,
    },
    groupName: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '900',
        textTransform: 'lowercase',
        letterSpacing: -0.5,
    },
    groupType: {
        color: '#FFFFFF',
        fontSize: 7,
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 1.5,
    }
});
