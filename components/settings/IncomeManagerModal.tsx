import * as React from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import { Modal } from '../ui/Modal';
import { Plus, Trash2, Edit2, DollarSign, Wallet } from 'lucide-react-native';
import { useAppStore, getTotalIncome } from '../../store/appStore';
import { formatCurrency } from '../../utils/currency';
import { Income } from '../../types';

interface IncomeManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function IncomeManagerModal({ isOpen, onClose }: IncomeManagerModalProps) {
    const { incomes, addIncome, updateIncome, deleteIncome } = useAppStore();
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
        <Modal isOpen={isOpen} onClose={() => { resetForm(); onClose(); }} title="Income Manager">
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>

                {/* Total Summary */}
                <View className="bg-[#1A1A1A] rounded-3xl p-6 mb-6 border border-zinc-800 items-center">
                    <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-1">Ingreso Mensual Total</Text>
                    <Text className="text-white text-3xl font-bold">{formatCurrency(totalIncome)}</Text>
                </View>

                {isAdding ? (
                    <View className="bg-[#1A1A1A] rounded-3xl p-5 border border-zinc-800 mb-6">
                        <Text className="text-white font-bold mb-4">{editingId ? 'Editar Ingreso' : 'Nuevo Ingreso'}</Text>

                        <Text className="text-zinc-500 text-[10px] font-bold uppercase mb-2 ml-1">Nombre</Text>
                        <TextInput
                            value={name}
                            onChangeText={setName}
                            placeholder="ej. Freelance, Sueldo..."
                            placeholderTextColor="#666"
                            className="bg-zinc-900 text-white rounded-xl px-4 h-12 mb-4 border border-zinc-800"
                        />

                        <Text className="text-zinc-500 text-[10px] font-bold uppercase mb-2 ml-1">Monto Mensual</Text>
                        <TextInput
                            value={amount}
                            onChangeText={setAmount}
                            placeholder="0.00"
                            placeholderTextColor="#666"
                            keyboardType="decimal-pad"
                            className="bg-zinc-900 text-white rounded-xl px-4 h-12 mb-6 border border-zinc-800"
                        />

                        <View className="flex-row gap-3">
                            <TouchableOpacity
                                onPress={resetForm}
                                className="flex-1 h-12 items-center justify-center rounded-xl border border-zinc-800"
                            >
                                <Text className="text-zinc-500 font-bold">Cancelar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={handleSave}
                                className="flex-1 h-12 items-center justify-center rounded-xl bg-white"
                            >
                                <Text className="text-black font-bold">Guardar</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                ) : (
                    <TouchableOpacity
                        onPress={() => setIsAdding(true)}
                        className="flex-row items-center justify-center p-4 rounded-2xl border border-dashed border-zinc-700 mb-6"
                    >
                        <Plus size={20} color="#E0E0E0" className="mr-2" />
                        <Text className="text-white font-medium">Agregar Fuente de Ingresos</Text>
                    </TouchableOpacity>
                )}

                <Text className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-4 ml-2">Tus Ingresos</Text>

                {incomes.map((income) => (
                    <View key={income.id} className="bg-[#1A1A1A] rounded-[24px] p-4 mb-3 border border-zinc-800 flex-row items-center justify-between">
                        <View className="flex-row items-center flex-1">
                            <View className="p-2 bg-zinc-800 rounded-xl mr-3">
                                <Wallet size={18} color="#E0E0E0" />
                            </View>
                            <View className="flex-1">
                                <Text className="text-white font-medium" numberOfLines={1}>{income.name}</Text>
                                <Text className="text-zinc-500 text-xs">{formatCurrency(income.amount)}</Text>
                            </View>
                        </View>
                        <View className="flex-row items-center gap-2">
                            <TouchableOpacity
                                onPress={() => handleEdit(income)}
                                className="p-2 bg-zinc-800 rounded-lg"
                            >
                                <Edit2 size={16} color="#9CA3AF" />
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => handleDelete(income.id)}
                                className="p-2 bg-zinc-800 rounded-lg"
                            >
                                <Trash2 size={16} color="#EF4444" />
                            </TouchableOpacity>
                        </View>
                    </View>
                ))}

                {incomes.length === 0 && !isAdding && (
                    <View className="items-center py-10">
                        <Text className="text-zinc-500 italic">No hay ingresos registrados</Text>
                    </View>
                )}

            </ScrollView>
        </Modal>
    );
}
