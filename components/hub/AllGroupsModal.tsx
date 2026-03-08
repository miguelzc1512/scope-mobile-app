import * as React from 'react';
import { View, Text, Pressable, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Modal } from '../ui/Modal';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';

interface Group {
    id: string;
    name: string;
    avatar: string;
    type?: string;
}

interface AllGroupsModalProps {
    isOpen: boolean;
    onClose: () => void;
    groups: Group[];
}

export function AllGroupsModal({ isOpen, onClose, groups }: AllGroupsModalProps) {
    const { colors, isDark } = useTheme();
    const router = useRouter();

    const handleGroupPress = (group: Group) => {
        onClose();
        router.push({
            pathname: `/groups/${group.id}`,
            params: { name: group.name, type: group.type || 'Grupo', avatar: group.avatar }
        });
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Tus Grupos">
            <View style={s.list}>
                {groups.map((group) => {
                    const groupAvatar = group.avatar || '#6366f1';
                    const isColor = groupAvatar.startsWith('#');
                    const isLightGroup = isColor && isLightColor(groupAvatar);

                    return (
                        <View key={group.id} style={[
                            s.pillWrapper,
                            { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: isDark ? colors.border : 'rgba(0,0,0,0.1)' },
                        ]}>
                            <TouchableOpacity
                                activeOpacity={0.85}
                                onPress={() => handleGroupPress(group)}
                                style={s.pillTouchable}
                            >
                                {/* Background Layer */}
                                {isColor ? (
                                    <View style={[
                                        StyleSheet.absoluteFill,
                                        { backgroundColor: groupAvatar }
                                    ]} />
                                ) : (
                                    <View style={StyleSheet.absoluteFill}>
                                        {isDark ? (
                                            <>
                                                <Image source={{ uri: groupAvatar }} style={StyleSheet.absoluteFill} />
                                                <BlurView
                                                    intensity={30}
                                                    tint="dark"
                                                    style={StyleSheet.absoluteFill}
                                                />
                                                <View style={[
                                                    s.overlay,
                                                    { backgroundColor: 'rgba(0,0,0,0.3)' }
                                                ]} />
                                            </>
                                        ) : (
                                            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface }]} />
                                        )}
                                    </View>
                                )}

                                {/* Content Layer */}
                                <View style={s.pillContent}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[
                                            s.groupName,
                                            { color: isDark ? '#FFFFFF' : '#000000' },
                                            isLightGroup && { color: '#000000' }
                                        ]} numberOfLines={1}>{group.name}</Text>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                                            <View style={[
                                                s.typeBadge,
                                                isDark ? { backgroundColor: 'rgba(255,255,255,0.2)' } : { backgroundColor: 'rgba(0,0,0,0.05)' },
                                                isLightGroup && { backgroundColor: 'rgba(0,0,0,0.1)' }
                                            ]}>
                                                <Text style={[
                                                    s.groupType,
                                                    { color: isDark ? '#FFFFFF' : '#000000' },
                                                    isLightGroup && { color: '#000000' }
                                                ]}>{group.type || 'Grupo'}</Text>
                                            </View>
                                        </View>
                                    </View>
                                    <View style={[
                                        s.detailBtn,
                                        isDark
                                            ? { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.1)' }
                                            : { backgroundColor: 'rgba(0,0,0,0.05)', borderColor: 'rgba(0,0,0,0.05)' },
                                        isLightGroup && { backgroundColor: 'rgba(0,0,0,0.1)', borderColor: 'rgba(0,0,0,0.1)' }
                                    ]}>
                                        <Text style={[
                                            s.detailBtnText,
                                            { color: isDark ? '#FFFFFF' : '#000000' },
                                            isLightGroup && { color: '#000000' }
                                        ]}>VER DETALLES</Text>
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

const s = StyleSheet.create({
    list: {
        gap: 16,
        paddingTop: 12,
        paddingHorizontal: 4,
    },
    pillWrapper: {
        width: '100%',
        minHeight: 88,
        borderRadius: 100,
        overflow: 'hidden',
    },
    pillTouchable: {
        flex: 1,
        minHeight: 88,
        borderRadius: 100,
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
    detailBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
    },
    detailBtnText: {
        color: '#FFFFFF',
        fontSize: 9,
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 2,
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
