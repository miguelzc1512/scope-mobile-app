import * as React from 'react';
import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Pressable, Modal } from 'react-native';
import { ChevronDown, User, Briefcase, Users } from 'lucide-react-native';
import Animated, { FadeIn, FadeOut, SlideInUp } from 'react-native-reanimated';

export type SpaceType = 'personal' | 'business' | 'shared';

interface Space {
    id: SpaceType;
    label: string;
    icon: React.ReactNode;
    color: string;
}

const SPACES: Space[] = [
    { id: 'personal', label: 'Personal', icon: <User size={20} color="#fff" />, color: '#3B82F6' },
    { id: 'business', label: 'Negocios', icon: <Briefcase size={20} color="#fff" />, color: '#10B981' },
    { id: 'shared', label: 'Shared', icon: <Users size={20} color="#fff" />, color: '#F59E0B' },
];

export function SpaceSwitcher() {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedSpace, setSelectedSpace] = useState<Space>(SPACES[0]);

    const handleSelect = (space: Space) => {
        setSelectedSpace(space);
        setIsOpen(false);
    };

    return (
        <View>
            <TouchableOpacity
                className="flex-row items-center bg-[#1A1A1A] px-4 py-2 rounded-full border border-zinc-800"
                onPress={() => setIsOpen(true)}
            >
                <View
                    style={{ backgroundColor: selectedSpace.color }}
                    className="w-2 h-2 rounded-full mr-2 shadow-sm"
                />
                <Text className="text-white font-bold text-sm mr-1 uppercase tracking-widest">
                    {selectedSpace.label}
                </Text>
                <ChevronDown size={14} color="#666" />
            </TouchableOpacity>

            <Modal
                transparent
                visible={isOpen}
                animationType="none"
                onRequestClose={() => setIsOpen(false)}
            >
                <Pressable
                    className="flex-1 bg-black/60 justify-center px-6"
                    onPress={() => setIsOpen(false)}
                >
                    <Animated.View
                        entering={FadeIn.duration(200)}
                        exiting={FadeOut.duration(200)}
                        className="bg-[#1A1A1A] rounded-3xl border border-zinc-800 overflow-hidden"
                    >
                        <View className="p-6 border-b border-zinc-800">
                            <Text className="text-gray-400 text-xs font-bold uppercase tracking-widest">Cambiar Espacio</Text>
                        </View>

                        {SPACES.map((space) => (
                            <TouchableOpacity
                                key={space.id}
                                className={`flex-row items-center p-6 border-b border-zinc-900/50 ${selectedSpace.id === space.id ? 'bg-[#222]' : ''}`}
                                onPress={() => handleSelect(space)}
                            >
                                <View
                                    style={{ backgroundColor: space.color }}
                                    className="w-10 h-10 rounded-2xl items-center justify-center mr-4 shadow-lg"
                                >
                                    {space.icon}
                                </View>
                                <View className="flex-1">
                                    <Text className="text-white font-bold text-lg">{space.label}</Text>
                                    <Text className="text-gray-500 text-xs">
                                        {space.id === 'personal' ? 'Tus finanzas individuales' :
                                            space.id === 'business' ? 'Gestión de empresa y gastos' :
                                                'Cuentas compartidas con otros'}
                                    </Text>
                                </View>
                                {selectedSpace.id === space.id && (
                                    <View className="w-2 h-2 rounded-full bg-blue-500" />
                                )}
                            </TouchableOpacity>
                        ))}
                    </Animated.View>
                </Pressable>
            </Modal>
        </View>
    );
}
