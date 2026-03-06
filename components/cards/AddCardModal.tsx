import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Modal } from '../ui/Modal';
import { HolographicCard, COLOR_DEFINITIONS } from './HolographicCard';
import type { CreditCard } from '../../types';

const COLORS = [
    { name: 'Black', key: 'bg-zinc-900' },
    { name: 'Blue', key: 'bg-blue-600' },
    { name: 'Indigo', key: 'bg-indigo-600' },
    { name: 'Emerald', key: 'bg-emerald-600' },
    { name: 'Rose', key: 'bg-rose-600' },
    { name: 'Amber', key: 'bg-amber-600' },
    { name: 'Purple', key: 'bg-purple-600' },
    { name: 'Slate', key: 'bg-slate-600' },
    { name: 'Silver', key: 'card-silver' },
    { name: 'Gold', key: 'card-gold' },
    { name: 'Metal', key: 'card-black-metal' },
];

const NETWORKS = [
    { id: 'visa', label: 'Visa' },
    { id: 'mastercard', label: 'MasterCard' },
    { id: 'amex', label: 'Amex' },
    { id: 'other', label: 'Otro' },
];

interface AddCardModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (card: Partial<CreditCard>) => void;
    initialData?: CreditCard | null;
}

export function AddCardModal({ isOpen, onClose, onSubmit, initialData }: AddCardModalProps) {
    const [alias, setAlias] = useState('');
    const [last4, setLast4] = useState('');
    const [color, setColor] = useState('bg-zinc-900');
    const [icon, setIcon] = useState('visa');
    const [cutoffDay, setCutoffDay] = useState('');
    const [paymentDueDay, setPaymentDueDay] = useState('');
    const [expiryDate, setExpiryDate] = useState('');
    const [interestRate, setInterestRate] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    React.useEffect(() => {
        if (initialData) {
            setAlias(initialData.alias || '');
            setLast4(initialData.last4Digits || '');
            setColor(initialData.color || 'bg-zinc-900');
            setIcon(initialData.icon || 'visa');
            setCutoffDay(initialData.cutoffDay ? initialData.cutoffDay.toString() : '');
            setPaymentDueDay(initialData.paymentDueDay ? initialData.paymentDueDay.toString() : '');
            setExpiryDate(initialData.expiryDate || '');
            setInterestRate(initialData.interestRate ? initialData.interestRate.toString() : '');
        } else {
            handleReset();
        }
    }, [initialData, isOpen]);

    const handleReset = () => {
        setAlias('');
        setLast4('');
        setColor('bg-zinc-900');
        setIcon('visa');
        setCutoffDay('');
        setPaymentDueDay('');
        setExpiryDate('');
        setInterestRate('');
        setError('');
    };

    const handleSubmit = () => {
        if (!alias.trim()) { setError('Agrega un alias'); return; }
        if (last4.length !== 4) { setError('Ingresa 4 dígitos'); return; }
        setLoading(true);
        onSubmit({
            ...initialData,
            alias: alias.trim(),
            last4Digits: last4,
            color,
            icon,
            expiryDate: expiryDate || undefined,
            interestRate: interestRate ? parseFloat(interestRate) : undefined,
            cutoffDay: cutoffDay ? parseInt(cutoffDay) : undefined,
            paymentDueDay: paymentDueDay ? parseInt(paymentDueDay) : undefined,
        });
        handleClose();
    };

    const handleClose = () => {
        if (!initialData) handleReset();
        setLoading(false);
        onClose();
    };

    const colorDef = COLOR_DEFINITIONS[color] ?? COLOR_DEFINITIONS['bg-zinc-900'];
    const netLabel = icon === 'visa' ? 'VISA' : icon === 'mastercard' ? 'MasterCard' : icon === 'amex' ? 'AMEX' : 'CARD';

    return (
        <Modal isOpen={isOpen} onClose={handleClose} title={initialData ? "Editar Tarjeta" : "Agregar Tarjeta"}>
            {error ? (
                <View style={s.errorBox}>
                    <Text style={s.errorText}>{error}</Text>
                </View>
            ) : null}

            {/* Live Preview (Premium Holographic) */}
            <View className="mb-8 items-center">
                <HolographicCard
                    card={{
                        id: 'preview',
                        alias: alias || 'Alias de Tarjeta',
                        last4Digits: last4 || '0000',
                        color: color,
                        icon: icon as any,
                        userId: 'preview',
                        limit: 0,
                        used: 0,
                        cutoffDay: parseInt(cutoffDay) || 0,
                        paymentDueDay: parseInt(paymentDueDay) || 0,
                        expiryDate: expiryDate || undefined
                    }}
                />
            </View>

            {/* Network Selector */}
            <Text style={s.label}>Red</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                {NETWORKS.map(n => (
                    <TouchableOpacity
                        key={n.id}
                        onPress={() => setIcon(n.id)}
                        style={[s.netPill, icon === n.id && s.netPillActive]}
                    >
                        <Text style={[s.netPillText, icon === n.id && s.netPillTextActive]}>{n.label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Alias */}
            <Text style={s.label}>Alias de la tarjeta</Text>
            <TextInput
                value={alias}
                onChangeText={setAlias}
                placeholder="ej. Amex Platinum"
                placeholderTextColor="#666"
                style={s.input}
            />

            {/* Last 4 */}
            <Text style={s.label}>Últimos 4 dígitos</Text>
            <TextInput
                value={last4}
                onChangeText={(t) => setLast4(t.replace(/[^0-9]/g, '').slice(0, 4))}
                placeholder="0000"
                placeholderTextColor="#666"
                keyboardType="number-pad"
                maxLength={4}
                style={s.input}
            />

            {/* Expiry & Interest Rate */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                    <Text style={s.label}>Vencimiento</Text>
                    <TextInput
                        value={expiryDate}
                        onChangeText={(t) => {
                            let val = t.replace(/[^0-9]/g, '');
                            if (val.length > 2) val = val.slice(0, 2) + '/' + val.slice(2, 4);
                            setExpiryDate(val.slice(0, 5));
                        }}
                        placeholder="MM/YY"
                        placeholderTextColor="#666"
                        keyboardType="number-pad"
                        maxLength={5}
                        style={s.input}
                    />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={s.label}> (CAT %)</Text>
                    <TextInput
                        value={interestRate}
                        onChangeText={setInterestRate}
                        placeholder="45.0"
                        placeholderTextColor="#666"
                        keyboardType="decimal-pad"
                        style={s.input}
                    />
                </View>
            </View>

            {/* Cutoff & Due */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                    <Text style={s.label}>Día de Corte</Text>
                    <TextInput
                        value={cutoffDay}
                        onChangeText={(t) => setCutoffDay(t.replace(/[^0-9]/g, '').slice(0, 2))}
                        placeholder="15"
                        placeholderTextColor="#666"
                        keyboardType="number-pad"
                        maxLength={2}
                        style={s.input}
                    />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={s.label}>Día de Pago</Text>
                    <TextInput
                        value={paymentDueDay}
                        onChangeText={(t) => setPaymentDueDay(t.replace(/[^0-9]/g, '').slice(0, 2))}
                        placeholder="5"
                        placeholderTextColor="#666"
                        keyboardType="number-pad"
                        maxLength={2}
                        style={s.input}
                    />
                </View>
            </View>

            {/* Color Swatches */}
            <Text style={[s.label, { marginBottom: 10 }]}>Color de Tarjeta</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
                {COLORS.map(c => {
                    const def = COLOR_DEFINITIONS[c.key];
                    const isMetallic = c.key.startsWith('card-');

                    return (
                        <TouchableOpacity
                            key={c.key}
                            onPress={() => setColor(c.key)}
                            style={{
                                width: 38, height: 38, borderRadius: 19,
                                overflow: 'hidden',
                                borderWidth: color === c.key ? 3 : 1,
                                borderColor: color === c.key ? '#E0E0E0' : '#3F3F46',
                            }}
                        >
                            {def ? (
                                <LinearGradient
                                    colors={def.colors}
                                    style={{ flex: 1 }}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                />
                            ) : (
                                <View style={{ flex: 1, backgroundColor: '#333' }} />
                            )}
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Actions */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity onPress={handleClose} style={s.btnOutline}>
                    <Text style={{ color: '#9CA3AF', fontWeight: 'bold', fontSize: 15 }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={!alias.trim() || last4.length !== 4 || loading}
                    style={[s.btnPrimary, (!alias.trim() || last4.length !== 4 || loading) && { opacity: 0.4 }]}
                >
                    {loading ? <ActivityIndicator color="#000" /> : (
                        <Text style={{ color: '#000', fontWeight: 'bold', fontSize: 15 }}>
                            {initialData ? "Guardar Cambios" : "Agregar Tarjeta"}
                        </Text>
                    )}
                </TouchableOpacity>
            </View>
        </Modal>
    );
}

const s = StyleSheet.create({
    errorBox: { backgroundColor: 'rgba(239,68,68,0.15)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', borderRadius: 12, padding: 12, marginBottom: 16 },
    errorText: { color: '#F87171', fontSize: 14, fontWeight: '500' },
    label: { color: '#9CA3AF', fontSize: 13, fontWeight: '600', marginBottom: 6 },
    input: { backgroundColor: '#1A1A1A', color: '#E0E0E0', borderWidth: 1, borderColor: '#3F3F46', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, marginBottom: 16 },

    netPill: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#3F3F46' },
    netPillActive: { backgroundColor: '#E0E0E0', borderColor: '#E0E0E0' },
    netPillText: { fontSize: 12, fontWeight: 'bold', color: '#9CA3AF' },
    netPillTextActive: { color: '#000' },

    btnOutline: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: '#3F3F46', alignItems: 'center' },
    btnPrimary: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#E0E0E0', alignItems: 'center' },
});
