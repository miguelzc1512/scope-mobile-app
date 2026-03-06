import * as React from 'react';
import { View, Text, Pressable, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Modal } from '../ui/Modal';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';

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
                    const isColor = group.avatar.startsWith('#');
                    const isLight = isColor && isLightColor(group.avatar);

                    return (
                        <View key={group.id} style={[
                            s.pillWrapper,
                            !isColor && { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.08)' }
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
                                        { backgroundColor: group.avatar }
                                    ]} />
                                ) : (
                                    <View style={StyleSheet.absoluteFill}>
                                        <Image source={{ uri: group.avatar }} style={StyleSheet.absoluteFill} />
                                        <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
                                        <View style={s.overlay} />
                                    </View>
                                )}

                                {/* Content Layer */}
                                <View style={s.pillContent}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[
                                            s.groupName,
                                            isLight && { color: '#000000' }
                                        ]} numberOfLines={1}>{group.name}</Text>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                                            <View style={[
                                                s.typeBadge,
                                                isLight ? { backgroundColor: 'rgba(0,0,0,0.1)' } : { backgroundColor: 'rgba(255,255,255,0.2)' }
                                            ]}>
                                                <Text style={[
                                                    s.groupType,
                                                    isLight && { color: '#000000' }
                                                ]}>{group.type || 'Grupo'}</Text>
                                            </View>
                                        </View>
                                    </View>
                                    <View style={[
                                        s.detailBtn,
                                        isLight
                                            ? { backgroundColor: 'rgba(0,0,0,0.1)', borderColor: 'rgba(0,0,0,0.1)' }
                                            : { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.1)' }
                                    ]}>
                                        <Text style={[
                                            s.detailBtnText,
                                            isLight && { color: '#000000' }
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

function isLightColor(hex: string) {
    if (!hex.startsWith('#')) return false;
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
