import * as React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Modal } from '../ui/Modal';
import { Users, Receipt } from 'lucide-react-native';
import { LiquidGlass } from '../ui/LiquidGlass';
import { useTheme } from '../../context/ThemeContext';

interface AddActionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddGroup: () => void;
    onAddExpense: () => void;
}

export function AddActionModal({ isOpen, onClose, onAddGroup, onAddExpense }: AddActionModalProps) {
    const { colors, isDark } = useTheme();

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="¿Qué quieres añadir?">
            <View className="flex-row gap-4 mt-8 mb-12">
                <Pressable
                    onPress={() => {
                        onAddGroup();
                    }}
                    className="flex-1"
                    style={({ pressed }) => [
                        pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }
                    ]}
                >
                    <LiquidGlass
                        intensity={isDark ? 30 : 50}
                        tint={isDark ? "dark" : "light"}
                        style={{ backgroundColor: isDark ? 'rgba(24, 24, 27, 0.5)' : colors.surface, borderColor: colors.border }}
                        className="p-8 rounded-[32px] border items-center justify-center"
                    >
                        <View className="w-16 h-16 rounded-full bg-blue-500/10 items-center justify-center mb-6">
                            <Users color="#3B82F6" size={32} />
                        </View>
                        <Text style={{ color: colors.textPrimary }} className="font-black text-xs uppercase tracking-[2px]">Grupo</Text>
                    </LiquidGlass>
                </Pressable>

                <Pressable
                    onPress={() => {
                        onAddExpense();
                    }}
                    className="flex-1"
                    style={({ pressed }) => [
                        pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }
                    ]}
                >
                    <LiquidGlass
                        intensity={isDark ? 30 : 50}
                        tint={isDark ? "dark" : "light"}
                        style={{ backgroundColor: isDark ? 'rgba(24, 24, 27, 0.5)' : colors.surface, borderColor: colors.border }}
                        className="p-8 rounded-[32px] border items-center justify-center"
                    >
                        <View className="w-16 h-16 rounded-full bg-emerald-500/10 items-center justify-center mb-6">
                            <Receipt color="#10B981" size={32} />
                        </View>
                        <Text style={{ color: colors.textPrimary }} className="font-black text-xs uppercase tracking-[2px]">Gasto</Text>
                    </LiquidGlass>
                </Pressable>
            </View>
        </Modal>
    );
}
