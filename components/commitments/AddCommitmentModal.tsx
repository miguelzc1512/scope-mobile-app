import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Modal } from '../ui/Modal';
import { CreditCard as CardIcon, Calendar as CalendarIcon, Info, CalendarDays } from 'lucide-react-native';
import { Calendar } from 'react-native-calendars';
import { useAppStore } from '../../store/appStore';
import type { Commitment, CreditCard } from '../../types';

interface AddCommitmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (commitment: Partial<Commitment>) => void;
    cards?: CreditCard[];
    initialData?: Partial<Commitment> | null;
}

export function AddCommitmentModal({ isOpen, onClose, onSubmit, cards = [], initialData }: AddCommitmentModalProps) {
    const { colors, isDark } = useTheme();
    const [name, setName] = useState('');
    const [totalAmount, setTotalAmount] = useState('');
    const [months, setMonths] = useState('');
    const [selectedCardId, setSelectedCardId] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { guideStep, setGuideStep } = useAppStore();

    const initialDateStr = new Date().toISOString().split('T')[0];
    const [expenseDate, setExpenseDate] = useState(initialDateStr);
    const [showCalendar, setShowCalendar] = useState(false);

    React.useEffect(() => {
        if (isOpen) {
            if (initialData) {
                setName(initialData.name || '');
                setTotalAmount(initialData.totalAmount?.toString() || '');
                setMonths(initialData.totalMonths?.toString() || '');
                setSelectedCardId(initialData.cardId || '');
                const d = initialData.startDate ? new Date(initialData.startDate) : new Date();
                setExpenseDate(d.toISOString().split('T')[0]);
                setShowCalendar(false);
            } else {
                setName('');
                setTotalAmount('');
                setMonths('');
                setSelectedCardId('');
                setExpenseDate(new Date().toISOString().split('T')[0]);
                setShowCalendar(false);
            }
            setError('');
        }
    }, [isOpen, initialData]);

    const handleSubmit = () => {
        setError('');
        setLoading(true);
        try {
            if (!name.trim()) throw new Error('Agrega un nombre');

            const total = parseFloat(totalAmount);
            const totalMonths = parseInt(months);
            if (isNaN(total) || isNaN(totalMonths) || total <= 0 || totalMonths <= 0) {
                throw new Error('Monto o meses inválidos');
            }

            const commitmentData: Partial<Commitment> = {
                ...(initialData?.id ? { id: initialData.id } : {}),
                name: name.trim(),
                type: 'debt',
                totalAmount: total,
                monthlyAmount: total / totalMonths,
                totalMonths,
                startDate: new Date(expenseDate + 'T12:00:00Z'),
                active: true,
            };

            if (selectedCardId) {
                commitmentData.cardId = selectedCardId;
            }

            onSubmit(commitmentData);
            setGuideStep('nav_cards');
            handleClose();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setName(''); setTotalAmount(''); setMonths('');
        setSelectedCardId(''); setError(''); setLoading(false);
        setShowCalendar(false);
        onClose();
    };

    const monthlyPreview = totalAmount && months &&
        !isNaN(parseFloat(totalAmount)) && !isNaN(parseInt(months)) && parseInt(months) > 0
        ? (parseFloat(totalAmount) / parseInt(months)).toFixed(2) : null;

    return (
        <Modal isOpen={isOpen} onClose={handleClose} title={initialData?.id ? "Editar Compromiso" : "Nuevo Compromiso"}>
            {error ? (
                <View style={s.errorBox}>
                    <Text style={s.errorText}>{error}</Text>
                </View>
            ) : null}

            {/* Header Aesthetic Icon */}
            <View style={[s.iconHeader, { backgroundColor: isDark ? 'rgba(39, 39, 42, 0.5)' : colors.surface, borderColor: colors.border }]}>
                <View style={[s.iconCircle, { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]}>
                    <CardIcon size={24} color="#3B82F6" />
                </View>
                <Text style={[s.headerDesc, { color: colors.textSecondary }]}>Registra una compra a meses o una deuda fija.</Text>
            </View>

            {/* Name */}
            <Text style={[s.label, { color: colors.textSecondary }]}>¿Qué compraste?</Text>
            <View>
                <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Ej. iPhone 16, MacBook, Vuelo..."
                    placeholderTextColor={isDark ? "#666" : "#A1A1AA"}
                    style={[s.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
                />
            </View>

            <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                    <Text style={[s.label, { color: colors.textSecondary }]}>Monto Total</Text>
                    <TextInput
                        value={totalAmount}
                        onChangeText={setTotalAmount}
                        placeholder="$0.00"
                        placeholderTextColor={isDark ? "#666" : "#A1A1AA"}
                        keyboardType="decimal-pad"
                        style={[s.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
                    />
                </View>
                <View style={{ width: 110 }}>
                    <Text style={[s.label, { color: colors.textSecondary }]}>Meses</Text>
                    <TextInput
                        value={months}
                        onChangeText={setMonths}
                        placeholder="12"
                        placeholderTextColor={isDark ? "#666" : "#A1A1AA"}
                        keyboardType="number-pad"
                        style={[s.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
                    />
                </View>
            </View>

            {/* DATE */}
            <Text style={[s.label, { color: colors.textSecondary }]}>Fecha de Inicio</Text>
            <TouchableOpacity
                onPress={() => setShowCalendar(!showCalendar)}
                style={[s.input, { backgroundColor: colors.surface, borderColor: colors.border, flexDirection: 'row', alignItems: 'center' }]}
            >
                <CalendarDays color={isDark ? "#52525B" : "#A1A1AA"} size={18} style={{ marginRight: 10 }} />
                <Text style={{ color: colors.textPrimary, fontSize: 16 }}>{expenseDate.split('-').reverse().join('/')}</Text>
            </TouchableOpacity>

            {showCalendar && (
                <View style={[s.calendarWrapper, { backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF', borderColor: isDark ? '#27272A' : '#E4E4E7' }]}>
                    <Calendar
                        current={expenseDate}
                        onDayPress={(day: any) => {
                            setExpenseDate(day.dateString);
                            setShowCalendar(false);
                        }}
                        markedDates={{
                            [expenseDate]: { selected: true, selectedColor: isDark ? '#FFFFFF' : '#000000', selectedTextColor: isDark ? '#000000' : '#FFFFFF' }
                        }}
                        theme={{
                            backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
                            calendarBackground: isDark ? '#1A1A1A' : '#FFFFFF',
                            textSectionTitleColor: '#71717A',
                            selectedDayBackgroundColor: isDark ? '#FFFFFF' : '#000000',
                            selectedDayTextColor: isDark ? '#000000' : '#FFFFFF',
                            todayTextColor: isDark ? '#FFFFFF' : '#000000',
                            dayTextColor: isDark ? '#E0E0E0' : '#27272A',
                            textDisabledColor: isDark ? '#3F3F46' : '#D4D4D8',
                            arrowColor: isDark ? '#FFFFFF' : '#000000',
                            monthTextColor: isDark ? '#FFFFFF' : '#000000',
                            textMonthFontWeight: 'bold',
                        }}
                    />
                </View>
            )}

            {/* Card Selector */}
            {cards.length > 0 && (
                <View style={{ marginBottom: 20 }}>
                    <Text style={[s.label, { color: colors.textSecondary }]}>Tarjeta Vinculada</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                        {cards.map(c => (
                            <TouchableOpacity
                                key={c.id}
                                onPress={() => setSelectedCardId(selectedCardId === c.id ? '' : c.id)}
                                style={[
                                    s.pill,
                                    { backgroundColor: colors.surface, borderColor: colors.border },
                                    selectedCardId === c.id && { backgroundColor: colors.textPrimary, borderColor: colors.textPrimary }
                                ]}
                            >
                                <Text style={[
                                    s.pillText,
                                    { color: colors.textSecondary },
                                    selectedCardId === c.id && { color: colors.background }
                                ]}>
                                    {c.alias}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            )}

            {/* Monthly Preview */}
            {monthlyPreview && (
                <View style={[s.preview, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View>
                        <Text style={{ color: colors.textSecondary, fontSize: 10, textTransform: 'uppercase', fontWeight: 'bold' }}>Pago Mensual</Text>
                        <Text style={{ color: colors.textPrimary, fontWeight: '900', fontSize: 24, marginTop: 2 }}>${monthlyPreview}</Text>
                    </View>
                    <CalendarIcon size={20} color="#3B82F6" opacity={0.5} />
                </View>
            )}

            {/* Actions */}
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                <TouchableOpacity onPress={handleClose} style={[s.btnOutline, { borderColor: colors.border }]}>
                    <Text style={[s.btnTextOutline, { color: colors.textSecondary }]}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={!name.trim() || loading}
                    style={[
                        s.btnPrimary,
                        { backgroundColor: colors.textPrimary },
                        (!name.trim() || loading) && { opacity: 0.4 }
                    ]}
                >
                    {loading ? <ActivityIndicator color={colors.background} /> : (
                        <Text style={[s.btnTextPrimary, { color: colors.background }]}>{initialData ? "Guardar Cambios" : "Guardar Compromiso"}</Text>
                    )}
                </TouchableOpacity>
            </View>
        </Modal>
    );
}

const s = StyleSheet.create({
    errorBox: { backgroundColor: 'rgba(239,68,68,0.15)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', borderRadius: 12, padding: 12, marginBottom: 16 },
    errorText: { color: '#F87171', fontSize: 14, fontWeight: '500' },
    iconHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1A1A', padding: 16, borderRadius: 16, marginBottom: 24, gap: 16, borderWidth: 1, borderColor: '#262626' },
    iconCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    headerDesc: { flex: 1, color: '#9CA3AF', fontSize: 13, lineHeight: 18 },
    label: { color: '#666', fontSize: 11, fontWeight: '900', textTransform: 'uppercase', marginBottom: 8, letterSpacing: 0.5 },
    input: { backgroundColor: '#1A1A1A', color: '#FFF', borderWidth: 1, borderColor: '#262626', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, marginBottom: 20 },
    pill: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#262626', backgroundColor: '#1A1A1A' },
    pillActive: { backgroundColor: '#E0E0E0', borderColor: '#E0E0E0' },
    pillText: { fontSize: 13, fontWeight: '700', color: '#9CA3AF' },
    pillTextActive: { color: '#000' },
    preview: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#262626', borderRadius: 16, padding: 20, marginBottom: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    btnOutline: { flex: 1, paddingVertical: 16, borderRadius: 14, borderWidth: 1, borderColor: '#262626', alignItems: 'center' },
    btnPrimary: { flex: 2, paddingVertical: 16, borderRadius: 14, backgroundColor: '#E0E0E0', alignItems: 'center' },
    btnTextOutline: { color: '#9CA3AF', fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' },
    btnTextPrimary: { color: '#000', fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' },
    calendarWrapper: {
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        padding: 8,
        marginTop: -8,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#27272A',
        overflow: 'hidden',
    },
});
