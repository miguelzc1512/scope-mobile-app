import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Modal } from '../ui/Modal';
import { Repeat, Bell, ShieldCheck } from 'lucide-react-native';
import type { Commitment, CreditCard } from '../../types';

interface AddSubscriptionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (commitment: Partial<Commitment>) => void;
    cards?: CreditCard[];
    initialData?: Partial<Commitment> | null;
}

export function AddSubscriptionModal({ isOpen, onClose, onSubmit, cards = [], initialData }: AddSubscriptionModalProps) {
    const { colors, isDark } = useTheme();
    const [name, setName] = useState('');
    const [monthlyCost, setMonthlyCost] = useState('');
    const [selectedCardId, setSelectedCardId] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    React.useEffect(() => {
        if (isOpen) {
            if (initialData) {
                setName(initialData.name || '');
                setMonthlyCost(initialData.monthlyAmount?.toString() || '');
                setSelectedCardId(initialData.cardId || '');
            } else {
                setName('');
                setMonthlyCost('');
                setSelectedCardId('');
            }
            setError('');
        }
    }, [isOpen, initialData]);

    const handleSubmit = () => {
        setError('');
        setLoading(true);
        try {
            if (!name.trim()) throw new Error('Agrega un nombre');

            const monthly = parseFloat(monthlyCost);
            if (isNaN(monthly) || monthly <= 0) throw new Error('Monto mensual inválido');

            const commitmentData: Partial<Commitment> = {
                ...(initialData?.id ? { id: initialData.id } : {}),
                name: name.trim(),
                type: 'subscription',
                monthlyAmount: monthly,
                startDate: initialData?.startDate || new Date(),
                active: true,
                cardId: selectedCardId || undefined
            };

            onSubmit(commitmentData);
            handleClose();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setName(''); setMonthlyCost('');
        setSelectedCardId(''); setError(''); setLoading(false);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={handleClose} title={initialData ? "Editar Suscripción" : "Nueva Suscripción"}>
            {error ? (
                <View style={s.errorBox}>
                    <Text style={s.errorText}>{error}</Text>
                </View>
            ) : null}

            {/* Header Aesthetic Icon */}
            <View style={[s.iconHeader, { backgroundColor: isDark ? 'rgba(39, 39, 42, 0.5)' : colors.surface, borderColor: colors.border }]}>
                <View style={[s.iconCircle, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
                    <Repeat size={24} color="#10B981" />
                </View>
                <Text style={[s.headerDesc, { color: colors.textSecondary }]}>Agrega servicios recurrentes como Netflix, Gym o suscripciones de Apps.</Text>
            </View>

            {/* Name */}
            <Text style={[s.label, { color: colors.textSecondary }]}>Nombre del Servicio</Text>
            <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Ej. Netflix, Spotify, iCloud..."
                placeholderTextColor={isDark ? "#666" : "#A1A1AA"}
                style={[s.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
            />

            <Text style={[s.label, { color: colors.textSecondary }]}>Costo Mensual</Text>
            <TextInput
                value={monthlyCost}
                onChangeText={setMonthlyCost}
                placeholder="$0.00"
                placeholderTextColor={isDark ? "#666" : "#A1A1AA"}
                keyboardType="decimal-pad"
                style={[s.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
            />

            {/* Card Selector */}
            {cards.length > 0 && (
                <View style={{ marginBottom: 20 }}>
                    <Text style={[s.label, { color: colors.textSecondary }]}>Tarjeta de Pago</Text>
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

            {/* Premium Note */}
            <View style={[s.noteBox, { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.05)' : 'rgba(16, 185, 129, 0.1)', borderColor: 'rgba(16, 185, 129, 0.2)' }]}>
                <ShieldCheck size={16} color="#10B981" opacity={0.6} />
                <Text style={[s.noteText, { color: isDark ? colors.textSecondary : '#10B981' }]}>Las suscripciones se calculan automáticamente cada mes en tu presupuesto libre.</Text>
            </View>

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
                        <Text style={[s.btnTextPrimary, { color: colors.background }]}>{initialData ? "Guardar Cambios" : "Guardar Suscripción"}</Text>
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
    noteBox: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: 'rgba(16, 185, 129, 0.05)', padding: 14, borderRadius: 14, marginBottom: 24, borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.1)' },
    noteText: { flex: 1, color: '#9CA3AF', fontSize: 12, fontStyle: 'italic' },
    btnOutline: { flex: 1, paddingVertical: 16, borderRadius: 14, borderWidth: 1, borderColor: '#262626', alignItems: 'center' },
    btnPrimary: { flex: 2, paddingVertical: 16, borderRadius: 14, backgroundColor: '#E0E0E0', alignItems: 'center' },
    btnTextOutline: { color: '#9CA3AF', fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' },
    btnTextPrimary: { color: '#000', fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' },
});
