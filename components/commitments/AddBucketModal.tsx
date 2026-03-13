import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { X, Target, Percent } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { cn } from '../../utils/cn';

interface AddBucketModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (bucket: { id?: string; name: string; percentage: number; color: string }) => void;
    onDelete?: (id: string) => void;
    initialData?: { id: string; name: string; percentage: number; color: string } | null;
}

const COLORS = [
    { name: 'emerald', class: 'bg-emerald-500' },
    { name: 'blue', class: 'bg-blue-500' },
    { name: 'rose', class: 'bg-rose-500' },
    { name: 'amber', class: 'bg-amber-500' },
    { name: 'violet', class: 'bg-violet-500' },
    { name: 'sky', class: 'bg-sky-400' },
    { name: 'fuchsia', class: 'bg-fuchsia-500' },
];

export function AddBucketModal({ isOpen, onClose, onSubmit, onDelete, initialData }: AddBucketModalProps) {
    const { colors, isDark } = useTheme();
    const [name, setName] = useState('');
    const [percentage, setPercentage] = useState('');
    const [selectedColor, setSelectedColor] = useState(COLORS[0].class);

    React.useEffect(() => {
        if (initialData) {
            setName(initialData.name);
            setPercentage(initialData.percentage.toString());
            setSelectedColor(initialData.color);
        } else {
            setName('');
            setPercentage('');
            setSelectedColor(COLORS[0].class);
        }
    }, [initialData, isOpen]);

    const handleSubmit = () => {
        if (!name || !percentage) return;

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onSubmit({
            id: initialData?.id,
            name,
            percentage: parseFloat(percentage),
            color: selectedColor
        });

        // Reset and close
        setName('');
        setPercentage('');
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "Editar Bucket" : "Nuevo Bucket"}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                className="w-full"
            >
                <View className="p-2">
                    <View className="flex-row justify-between items-center mb-8">
                        <View className="flex-row items-center gap-3">
                            <View style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)' }} className="w-10 h-10 rounded-2xl items-center justify-center">
                                <Target size={20} color="#3b82f6" />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="text-xl font-black tracking-tight">{initialData ? "Editar Bucket" : "Nuevo Bucket"}</Text>
                        </View>

                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        className="space-y-6"
                        contentContainerStyle={{ paddingBottom: 40 }}
                    >
                        {/* Name Input */}
                        <View className="mb-5">
                            <Text style={{ color: colors.textSecondary }} className="text-[12px] font-semibold mb-2 ml-1">Nombre del Objetivo</Text>
                            <TextInput
                                style={{
                                    backgroundColor: colors.background,
                                    borderColor: colors.border,
                                    color: colors.textPrimary,
                                    fontSize: 16,
                                    height: 48,
                                    borderWidth: 1,
                                    borderRadius: 12,
                                    paddingHorizontal: 16,
                                    paddingBottom: name.length > 0 ? 0 : 16,
                                    paddingVertical: 0
                                }}
                                placeholder="Ej. Fondo de Emergencia"
                                placeholderTextColor={colors.textMuted}
                                value={name}
                                onChangeText={setName}
                            />
                        </View>

                        {/* Percentage Input */}
                        <View className="mb-5">
                            <Text style={{ color: colors.textSecondary }} className="text-[12px] font-semibold mb-2 ml-1">Asignación (%)</Text>
                            <View style={{ backgroundColor: colors.background, borderColor: colors.border }} className="rounded-xl border px-4 h-12 flex-row items-center">
                                <TextInput
                                    style={{ color: colors?.textPrimary || '#FFFFFF', flex: 1, fontSize: 16, paddingVertical: 0 }}
                                    placeholder="0"
                                    placeholderTextColor={colors?.textMuted || '#A1A1AA'}
                                    keyboardType="numeric"
                                    value={percentage}
                                    onChangeText={setPercentage}
                                />
                                <Percent size={18} color={colors.textMuted} />
                            </View>
                            <Text style={{ color: colors?.textMuted || '#A1A1AA' }} className="text-[10px] mt-2 ml-1 italic font-medium">
                                Se calcula sobre tu ingreso total mensual.
                            </Text>
                        </View>

                        {/* Color Picker */}
                        <View>
                            <Text style={{ color: colors.textSecondary }} className="text-[10px] font-black uppercase tracking-widest mb-4 ml-1">Color Distintivo</Text>
                            <View className="flex-row flex-wrap gap-3">
                                {COLORS.map((color) => (
                                    <TouchableOpacity
                                        key={color.name}
                                        onPress={() => {
                                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                            setSelectedColor(color.class);
                                        }}
                                        className={cn(
                                            "w-10 h-10 rounded-full items-center justify-center p-1 border-2",
                                            selectedColor === color.class ? (isDark ? "border-white" : "border-black") : "border-transparent"
                                        )}
                                    >
                                        <View className={cn("w-full h-full rounded-full", color.class)} />
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        <Button
                            onPress={handleSubmit}
                            style={{ backgroundColor: colors.textPrimary }}
                            className="rounded-[24px] h-14 mt-6 items-center justify-center"
                        >
                            <Text style={{ color: colors.background, textAlign: 'center' }} className="font-black uppercase tracking-widest leading-none flex-1">
                                {initialData ? "Guardar Cambios" : "Crear Bucket"}
                            </Text>
                        </Button>

                        {initialData && (
                            <TouchableOpacity
                                onPress={() => {
                                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                                    onDelete?.(initialData.id);
                                    onClose();
                                }}
                                className="mt-4 items-center justify-center p-4"
                            >
                                <Text className="text-rose-500 font-bold uppercase tracking-widest text-[10px]">Eliminar Bucket</Text>
                            </TouchableOpacity>
                        )}
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
