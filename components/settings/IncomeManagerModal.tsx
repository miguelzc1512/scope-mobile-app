import * as React from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import { Modal } from '../ui/Modal';
import { useTheme } from '../../context/ThemeContext';
import { Plus, Trash2, Edit2, DollarSign, Wallet } from 'lucide-react-native';
import { useAppStore, getTotalIncome } from '../../store/appStore';
import { GuidePulse } from '../ui/GuidePulse';
import { formatCurrency } from '../../utils/currency';
import { Income } from '../../types';

interface IncomeManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
    onFullyClosed?: () => void;
}

export function IncomeManagerModal({ isOpen, onClose, onSuccess, onFullyClosed }: IncomeManagerModalProps) {
    const { colors, isDark } = useTheme();
    const { incomes, addIncome, updateIncome, deleteIncome, guideStep, setGuideStep, skipTutorial, currentPlan } = useAppStore();
    const { PLAN_LIMITS } = require('../../utils/planLimits');
    const [isAdding, setIsAdding] = React.useState(false);
    const [editingId, setEditingId] = React.useState<string | null>(null);

    // Form State
    const [name, setName] = React.useState('');
    const [amount, setAmount] = React.useState('');
    const [frequency, setFrequency] = React.useState<Income['frequency']>('monthly');

    const resetForm = () => {
        setName('');
        setAmount('');
        setFrequency('monthly');
        setIsAdding(false);
        setEditingId(null);
    };

    const handleEdit = (income: Income) => {
        setName(income.name);
        setAmount(income.amount.toString());
        setFrequency(income.frequency);
        setEditingId(income.id);
        setIsAdding(true);
    };

    const handleSave = () => {
        if (!name.trim() || !amount.trim()) return;

        // Límite por plan
        const limit = PLAN_LIMITS[currentPlan].maxIngresos;
        if (!editingId && incomes.length >= limit) {
            Alert.alert(
                "Límite alcanzado",
                `Tu plan ${currentPlan} permite un máximo de ${limit} ${limit === 1 ? 'fuente' : 'fuentes'} de ingresos.`
            );
            return;
        }

        const incomeData: Income = {
            id: editingId || Date.now().toString(),
            name: name.trim(),
            amount: parseFloat(amount),
            frequency: frequency
        };

        if (editingId) {
            updateIncome(incomeData);
        } else {
            addIncome(incomeData);
            // Complete the guide if it was at the last step
            if (guideStep === 'add_income') {
                setGuideStep('scroll_to_commitments');
                onSuccess?.();
            }
        }
        resetForm();
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            "Eliminar Ingreso",
            "¿Estás seguro de que quieres eliminar esta fuente de ingresos?",
            [
                { text: "Cancelar", style: "cancel" },
                { text: "Eliminar", onPress: () => deleteIncome(id), style: "destructive" }
            ]
        );
    };

    const totalIncome = React.useMemo(() => getTotalIncome(incomes), [incomes]);

    return (
        <Modal 
            isOpen={isOpen} 
            onClose={() => { resetForm(); onClose(); }} 
            title="Income Manager"
            onFullyClosed={onFullyClosed}
        >
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>

                {/* Total Summary */}
                <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="rounded-3xl p-6 mb-6 border items-center">
                    <Text style={{ color: colors.textSecondary }} className="text-xs font-bold uppercase tracking-widest mb-1">Ingreso Mensual Total</Text>
                    <Text style={{ color: colors.textPrimary }} className="text-3xl font-bold">{formatCurrency(totalIncome)}</Text>
                </View>

                {isAdding ? (
                    <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="rounded-3xl p-5 border mb-6">
                        <Text style={{ color: colors.textPrimary }} className="font-bold mb-4">{editingId ? 'Editar Ingreso' : 'Nuevo Ingreso'}</Text>

                        <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold uppercase mb-2 ml-1">Nombre</Text>
                        <TextInput
                            value={name}
                            onChangeText={setName}
                            placeholder="ej. Freelance, Sueldo..."
                            placeholderTextColor={isDark ? "#4B5563" : "#A1A1AA"}
                            style={{ backgroundColor: colors.surfaceHover, color: colors.textPrimary, borderColor: colors.border }}
                            className="rounded-xl px-4 h-12 mb-4 border"
                        />

                        <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold uppercase mb-2 ml-1">Monto Mensual</Text>
                        <TextInput
                            value={amount}
                            onChangeText={setAmount}
                            placeholder="0.00"
                            placeholderTextColor={isDark ? "#4B5563" : "#A1A1AA"}
                            keyboardType="decimal-pad"
                            style={{ backgroundColor: colors.surfaceHover, color: colors.textPrimary, borderColor: colors.border }}
                            className="rounded-xl px-4 h-12 mb-6 border"
                        />

                        <View className="flex-row gap-3">
                            <TouchableOpacity
                                onPress={resetForm}
                                style={{ borderColor: colors.border }}
                                className="flex-1 h-12 items-center justify-center rounded-xl border"
                            >
                                <Text style={{ color: colors.textSecondary }} className="font-bold">Cancelar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={handleSave}
                                style={{ backgroundColor: colors.textPrimary }}
                                className="flex-1 h-12 items-center justify-center rounded-xl"
                            >
                                <Text style={{ color: colors.background }} className="font-bold">Guardar</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                ) : (
                    <TouchableOpacity
                        onPress={() => setIsAdding(true)}
                        style={{
                            borderColor: colors.border,
                            zIndex: guideStep === 'add_income' ? 100 : 1,
                            elevation: guideStep === 'add_income' ? 10 : 0
                        }}
                        className="flex-row items-center justify-center p-4 rounded-2xl border border-dashed mb-6"
                    >
                        <Plus size={20} color={colors.textPrimary} className="mr-2" />
                        <Text style={{ color: colors.textPrimary }} className="font-medium">Agregar Fuente de Ingresos</Text>

                        <GuidePulse
                            visible={guideStep === 'add_income'}
                            message="Pulsa aquí para agregar"
                            position={{ top: 5, right: 170 }}
                            messageOffset={{ x: 0, y: -10 }}
                            onSkip={skipTutorial}
                        />
                    </TouchableOpacity>
                )}

                <Text style={{ color: colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest mb-4 ml-2">Tus Ingresos</Text>

                {incomes.map((income) => (
                    <View key={income.id} style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="rounded-[24px] p-4 mb-3 border flex-row items-center justify-between">
                        <View className="flex-row items-center flex-1">
                            <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-xl mr-3">
                                <Wallet size={18} color={colors.textPrimary} />
                            </View>
                            <View className="flex-1">
                                <Text style={{ color: colors.textPrimary }} className="font-medium" numberOfLines={1}>{income.name}</Text>
                                <Text style={{ color: colors.textSecondary }} className="text-xs">{formatCurrency(income.amount)}</Text>
                            </View>
                        </View>
                        <View className="flex-row items-center gap-2">
                            <TouchableOpacity
                                onPress={() => handleEdit(income)}
                                style={{ backgroundColor: colors.surfaceHover }}
                                className="p-2 rounded-lg"
                            >
                                <Edit2 size={16} color={colors.textSecondary} />
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => handleDelete(income.id)}
                                style={{ backgroundColor: colors.surfaceHover }}
                                className="p-2 rounded-lg"
                            >
                                <Trash2 size={16} color="#EF4444" />
                            </TouchableOpacity>
                        </View>
                    </View>
                ))}

                {incomes.length === 0 && !isAdding && (
                    <View className="items-center py-10">
                        <Text style={{ color: colors.textMuted }} className="italic">No hay ingresos registrados</Text>
                    </View>
                )}

            </ScrollView>
        </Modal>
    );
}
