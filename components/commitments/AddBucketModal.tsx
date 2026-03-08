import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { X, Target, Percent } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { cn } from '../../utils/cn';

interface AddBucketModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (bucket: { name: string; percentage: number; color: string }) => void;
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

export function AddBucketModal({ isOpen, onClose, onSubmit }: AddBucketModalProps) {
    const [name, setName] = useState('');
    const [percentage, setPercentage] = useState('');
    const [selectedColor, setSelectedColor] = useState(COLORS[0].class);

    const handleSubmit = () => {
        if (!name || !percentage) return;

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onSubmit({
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
        <Modal isOpen={isOpen} onClose={onClose} title="Nuevo Bucket">
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                className="w-full"
            >
                <View className="bg-[#1A1A1A] rounded-[40px] p-8 border border-zinc-800 shadow-2xl">
                    <View className="flex-row justify-between items-center mb-8">
                        <View className="flex-row items-center gap-3">
                            <View className="w-10 h-10 rounded-2xl bg-blue-500/20 items-center justify-center">
                                <Target size={20} color="#3b82f6" />
                            </View>
                            <Text className="text-white text-xl font-black tracking-tight">Nuevo Bucket</Text>
                        </View>
                        <TouchableOpacity
                            onPress={onClose}
                            className="w-8 h-8 rounded-full bg-zinc-800 items-center justify-center"
                        >
                            <X size={16} color="#9CA3AF" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        className="space-y-6"
                        contentContainerStyle={{ paddingBottom: 40 }}
                    >
                        {/* Name Input */}
                        <View>
                            <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-3 ml-1">Nombre del Objetivo</Text>
                            <View className="bg-zinc-900 rounded-2xl border border-zinc-800 px-4 py-1">
                                <TextInput
                                    className="text-white font-bold h-12 py-0"
                                    placeholder="Ej. Fondo de Emergencia"
                                    placeholderTextColor="#4B5563"
                                    value={name}
                                    onChangeText={setName}
                                />
                            </View>
                        </View>

                        {/* Percentage Input */}
                        <View>
                            <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-3 ml-1">Asignación (%)</Text>
                            <View className="bg-zinc-900 rounded-2xl border border-zinc-800 px-4 py-1 flex-row items-center">
                                <TextInput
                                    className="flex-1 text-white font-bold h-12 py-0"
                                    placeholder="0"
                                    placeholderTextColor="#4B5563"
                                    keyboardType="numeric"
                                    value={percentage}
                                    onChangeText={setPercentage}
                                />
                                <Percent size={16} color="#4B5563" />
                            </View>
                            <Text className="text-zinc-600 text-[10px] mt-2 ml-1 italic font-medium">
                                Se calcula sobre tu ingreso libre mensual.
                            </Text>
                        </View>

                        {/* Color Picker */}
                        <View>
                            <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-4 ml-1">Color Distintivo</Text>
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
                                            selectedColor === color.class ? "border-white" : "border-transparent"
                                        )}
                                    >
                                        <View className={cn("w-full h-full rounded-full", color.class)} />
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        <Button
                            onPress={handleSubmit}
                            className="bg-white rounded-[24px] h-14 mt-6 items-center justify-center shadow-lg"
                        >
                            <Text className="text-black font-black uppercase tracking-widest leading-none">Crear Bucket</Text>
                        </Button>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
