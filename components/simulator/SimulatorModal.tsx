import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, StyleSheet } from 'react-native';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Calculator, AlertCircle, TrendingUp, Calendar as CalendarIcon } from 'lucide-react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface SimulatorModalProps {
    isOpen: boolean;
    onClose: () => void;
    monthlyIncome: number;
    currentCommitted: number;
}

export function SimulatorModal({ isOpen, onClose, monthlyIncome, currentCommitted }: SimulatorModalProps) {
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
                <View className="bg-zinc-900/50 p-4 rounded-2xl border border-zinc-800 flex-row items-center mb-6">
                    <AlertCircle size={20} color="#F59E0B" style={{ marginRight: 12 }} />
                    <Text className="text-zinc-400 text-xs flex-1">
                        Calcula el impacto de un nuevo gasto en tu salud financiera antes de comprometerte.
                    </Text>
                </View>

                {/* Inputs */}
                <View className="space-y-4 mb-8">
                    <View className="space-y-2">
                        <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest px-1">Monto Total</Text>
                        <Input
                            placeholder="0.00"
                            keyboardType="numeric"
                            value={amount}
                            onChangeText={setAmount}
                            className="bg-[#1A1A1A] border-zinc-800 text-white h-14 text-lg"
                        />
                    </View>

                    <View className="space-y-2">
                        <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest px-1">Plazo (Meses)</Text>
                        <View className="flex-row space-x-2">
                            {['1', '3', '6', '12', '18', '24'].map((m) => (
                                <TouchableOpacity
                                    key={m}
                                    onPress={() => setMonths(m)}
                                    className={`flex-1 h-12 rounded-xl items-center justify-center border ${months === m ? 'bg-white border-white' : 'bg-zinc-900 border-zinc-800'}`}
                                >
                                    <Text className={`font-bold ${months === m ? 'text-black' : 'text-zinc-400'}`}>{m}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>

                {/* Analysis UI */}
                {numAmount > 0 && (
                    <Animated.View entering={FadeInUp} className="space-y-4">
                        <View className="bg-[#1A1A1A] rounded-3xl p-6 border border-zinc-800">
                            <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-4">Análisis de Impacto</Text>

                            <View className="flex-row justify-between items-end mb-6">
                                <View>
                                    <Text className="text-zinc-500 text-xs mb-1">Costo Mensual</Text>
                                    <Text className="text-3xl font-bold text-white">${monthlyImpact.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                                </View>
                                <View className="items-end">
                                    <Text className="text-zinc-500 text-xs mb-1">Nueva Carga</Text>
                                    <Text className={`text-xl font-bold ${isDangerous ? 'text-red-500' : 'text-emerald-500'}`}>
                                        {newPercentage.toFixed(1)}%
                                    </Text>
                                </View>
                            </View>

                            {/* Progress Bar Comparison */}
                            <View className="h-3 bg-zinc-800 rounded-full overflow-hidden flex-row">
                                <View style={{ width: `${previousPercentage}%` }} className="h-full bg-zinc-600" />
                                <View style={{ width: `${newPercentage - previousPercentage}%` }} className={`h-full ${isDangerous ? 'bg-red-500' : 'bg-blue-500'}`} />
                            </View>
                            <View className="flex-row justify-between mt-2">
                                <Text className="text-[10px] text-zinc-500 uppercase font-bold">Estado Actual</Text>
                                <Text className="text-[10px] text-zinc-500 uppercase font-bold">+ Impacto</Text>
                            </View>
                        </View>

                        <View className={`p-4 rounded-2xl flex-row items-center ${isDangerous ? 'bg-red-500/10 border border-red-500/20' : 'bg-emerald-500/10 border border-emerald-500/20'}`}>
                            <TrendingUp size={20} color={isDangerous ? '#EF4444' : '#10B981'} style={{ marginRight: 12 }} />
                            <Text className={`text-xs flex-1 font-medium ${isDangerous ? 'text-red-400' : 'text-emerald-400'}`}>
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
                            // En una app real, esto pasaría los datos al modal de creación
                            handleClose();
                        }}
                    />
                </View>
            </ScrollView>
        </Modal>
    );
}

import { TouchableOpacity } from 'react-native';
