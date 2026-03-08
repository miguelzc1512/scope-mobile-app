import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Calculator, AlertCircle, TrendingUp, Calendar as CalendarIcon } from 'lucide-react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';

interface SimulatorModalProps {
    isOpen: boolean;
    onClose: () => void;
    monthlyIncome: number;
    currentCommitted: number;
}

export function SimulatorModal({ isOpen, onClose, monthlyIncome, currentCommitted }: SimulatorModalProps) {
    const { colors, isDark } = useTheme();
    const [amount, setAmount] = useState('');
    const [months, setMonths] = useState('12');

    const numAmount = parseFloat(amount) || 0;
    const numMonths = parseInt(months) || 1;
    const monthlyImpact = numAmount / numMonths;

    const newCommitted = currentCommitted + monthlyImpact;
    const newPercentage = (newCommitted / monthlyIncome) * 100;
    const previousPercentage = (currentCommitted / monthlyIncome) * 100;
    const isDangerous = newPercentage > 70;

    const handleClose = () => {
        setAmount('');
        setMonths('12');
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={handleClose} title="Simulador Preventivo">
            <ScrollView className="space-y-6" showsVerticalScrollIndicator={false}>
                <View
                    style={{ backgroundColor: isDark ? 'rgba(39, 39, 42, 0.5)' : colors.surface, borderColor: colors.border }}
                    className="p-4 rounded-2xl border flex-row items-center mb-6"
                >
                    <AlertCircle size={20} color="#F59E0B" style={{ marginRight: 12 }} />
                    <Text style={{ color: colors.textSecondary }} className="text-xs flex-1">
                        Calcula el impacto de un nuevo gasto en tu salud financiera antes de comprometerte.
                    </Text>
                </View>

                {/* Inputs */}
                <View className="space-y-4 mb-8">
                    <View className="space-y-2">
                        <Text style={{ color: colors.textSecondary }} className="text-xs font-bold uppercase tracking-widest px-1">Monto Total</Text>
                        <Input
                            placeholder="0.00"
                            keyboardType="numeric"
                            value={amount}
                            onChangeText={setAmount}
                            className="text-lg"
                        />
                    </View>

                    <View className="space-y-2">
                        <Text style={{ color: colors.textSecondary }} className="text-xs font-bold uppercase tracking-widest px-1">Plazo (Meses)</Text>
                        <View className="flex-row space-x-2">
                            {['1', '3', '6', '12', '18', '24'].map((m) => (
                                <TouchableOpacity
                                    key={m}
                                    onPress={() => setMonths(m)}
                                    style={{
                                        backgroundColor: months === m ? colors.textPrimary : colors.surface,
                                        borderColor: months === m ? colors.textPrimary : colors.border
                                    }}
                                    className="flex-1 h-12 rounded-xl items-center justify-center border"
                                >
                                    <Text
                                        style={{ color: months === m ? colors.background : colors.textSecondary }}
                                        className="font-bold"
                                    >
                                        {m}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>

                {/* Analysis UI */}
                {numAmount > 0 && (
                    <Animated.View entering={FadeInUp}>
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="rounded-3xl p-6 border">
                            <Text style={{ color: colors.textSecondary }} className="text-xs font-bold uppercase tracking-widest mb-4">Análisis de Impacto</Text>

                            <View className="flex-row justify-between items-end mb-6">
                                <View>
                                    <Text style={{ color: colors.textSecondary }} className="text-xs mb-1">Costo Mensual</Text>
                                    <Text style={{ color: colors.textPrimary }} className="text-3xl font-bold">${monthlyImpact.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                                </View>
                                <View className="items-end">
                                    <Text style={{ color: colors.textSecondary }} className="text-xs mb-1">Nueva Carga</Text>
                                    <Text className={`text-xl font-bold ${isDangerous ? 'text-red-500' : 'text-emerald-500'}`}>
                                        {newPercentage.toFixed(1)}%
                                    </Text>
                                </View>
                            </View>

                            {/* Progress Bar Comparison */}
                            <View style={{ backgroundColor: isDark ? colors.border : '#E4E4E7' }} className="h-3 rounded-full overflow-hidden flex-row">
                                <View style={{ width: `${previousPercentage}%`, backgroundColor: isDark ? '#52525B' : '#A1A1AA' }} className="h-full" />
                                <View style={{ width: `${newPercentage - previousPercentage}%` }} className={`h-full ${isDangerous ? 'bg-red-500' : 'bg-blue-500'}`} />
                            </View>
                            <View className="flex-row justify-between mt-2">
                                <Text style={{ color: colors.textMuted }} className="text-[10px] uppercase font-bold">Estado Actual</Text>
                                <Text style={{ color: colors.textMuted }} className="text-[10px] uppercase font-bold">+ Impacto</Text>
                            </View>
                        </View>

                        <View
                            style={{
                                backgroundColor: isDangerous ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                                borderColor: isDangerous ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)'
                            }}
                            className="p-4 rounded-2xl flex-row items-center mt-8" // Added mt-8 for more padding as requested
                        >
                            <TrendingUp size={20} color={isDangerous ? '#EF4444' : '#10B981'} style={{ marginRight: 12 }} />
                            <Text className={`text-xs flex-1 font-medium ${isDangerous ? (isDark ? 'text-red-400' : 'text-red-600') : (isDark ? 'text-emerald-400' : 'text-emerald-600')}`}>
                                {isDangerous
                                    ? 'Este gasto compromete seriamente tu liquidez. Se recomienda evitarlo por ahora.'
                                    : 'El impacto es manejable dentro de tu presupuesto actual.'}
                            </Text>
                        </View>
                    </Animated.View>
                )}

                <View className="flex-row gap-4 mt-8 pb-4">
                    <Button variant="outline" className="flex-1" label="Cerrar" onPress={handleClose} />
                    <Button
                        variant="default"
                        className="flex-1"
                        label="Registrar"
                        disabled={numAmount <= 0}
                        onPress={() => {
                            handleClose();
                        }}
                    />
                </View>
            </ScrollView>
        </Modal>
    );
}
