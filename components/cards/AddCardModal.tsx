import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Modal } from '../ui/Modal';
import { HolographicCard, COLOR_DEFINITIONS } from './HolographicCard';
import { useTheme } from '../../context/ThemeContext';
import { useAppStore } from '../../store/appStore';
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
    const { colors, isDark } = useTheme();
    const { guideStep, setGuideStep } = useAppStore();
    const [alias, setAlias] = useState('');
    const [last4, setLast4] = useState('');
    const [color, setColor] = useState('bg-zinc-900');
    const [icon, setIcon] = useState('visa');
    const [cutoffDay, setCutoffDay] = useState('');
    const [paymentDueDay, setPaymentDueDay] = useState('');
    const [expiryDate, setExpiryDate] = useState('');
    const [interestRate, setInterestRate] = useState('');
    const [creditLimit, setCreditLimit] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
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
            setCreditLimit(initialData.creditLimit ? initialData.creditLimit.toString() : '');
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
        setCreditLimit('');
        setErrors({});
    };

    const handleSubmit = () => {
        const newErrors: Record<string, string> = {};

        if (!alias.trim()) newErrors.alias = 'Agrega un alias';
        if (last4.length !== 4) newErrors.last4 = 'Ingresa 4 dígitos';

        // 1. Validate Expiry Date (MM/YY)
        if (expiryDate) {
            const [mm, yy] = expiryDate.split('/').map(Number);
            const now = new Date();
            const currentYear = parseInt(now.getFullYear().toString().slice(-2));
            const currentMonth = now.getMonth() + 1;

            if (!mm || !yy || mm < 1 || mm > 12) {
                newErrors.expiryDate = 'Fecha inválida (MM/YY)';
            } else if (yy < currentYear || (yy === currentYear && mm < currentMonth)) {
                newErrors.expiryDate = 'La tarjeta ya venció';
            }
        }

        // 2. Validate Days (1-31)
        const cDay = parseInt(cutoffDay);
        const pDay = parseInt(paymentDueDay);

        if (cutoffDay && (isNaN(cDay) || cDay < 1 || cDay > 31)) {
            newErrors.cutoffDay = 'Debe ser entre 1 y 31';
        }
        if (paymentDueDay && (isNaN(pDay) || pDay < 1 || pDay > 31)) {
            newErrors.paymentDueDay = 'Debe ser entre 1 y 31';
        }

        // 3. Validate CAT (max 3 digits)
        const cat = parseFloat(interestRate);
        if (interestRate && (isNaN(cat) || cat >= 1000)) {
            newErrors.interestRate = 'No puede superar 3 dígitos';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setErrors({});
        setLoading(true);
        if (guideStep === 'add_card') {
            setGuideStep('nav_calendar');
        }

        onSubmit({
            ...initialData,
            alias: alias.trim(),
            last4Digits: last4,
            color,
            icon,
            expiryDate: expiryDate || undefined,
            interestRate: interestRate ? parseFloat(interestRate) : undefined,
            creditLimit: creditLimit ? parseFloat(creditLimit) : 0,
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

    return (
        <Modal isOpen={isOpen} onClose={handleClose} title={initialData ? "Editar Tarjeta" : "Agregar Tarjeta"}>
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
                        creditLimit: parseFloat(creditLimit) || 0,
                        used: 0,
                        cutoffDay: parseInt(cutoffDay) || 0,
                        paymentDueDay: parseInt(paymentDueDay) || 0,
                        expiryDate: expiryDate || undefined
                    }}
                />
            </View>

            {/* Network Selector */}
            <Text style={[s.label, { color: colors.textSecondary }]}>Red</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                {NETWORKS.map(n => (
                    <TouchableOpacity
                        key={n.id}
                        onPress={() => setIcon(n.id)}
                        style={[
                            s.netPill,
                            { borderColor: colors.border },
                            icon === n.id && { backgroundColor: isDark ? '#E0E0E0' : '#000000', borderColor: isDark ? '#E0E0E0' : '#000000' }
                        ]}
                    >
                        <Text style={[
                            s.netPillText,
                            { color: colors.textMuted },
                            icon === n.id && { color: isDark ? '#000' : '#FFF' }
                        ]}>{n.label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Form Fields */}
            <FormField
                label="Alias de la tarjeta"
                value={alias}
                onChangeText={(t: string) => { setAlias(t); if (errors.alias) setErrors(prev => ({ ...prev, alias: '' })); }}
                placeholder="ej. Amex Platinum"
                error={errors.alias}
                colors={colors}

            />

            <FormField
                label="Últimos 4 dígitos"
                value={last4}
                onChangeText={(t: string) => {
                    setLast4(t.replace(/[^0-9]/g, '').slice(0, 4));
                    if (errors.last4) setErrors(prev => ({ ...prev, last4: '' }));
                }}
                placeholder="0000"
                keyboardType="number-pad"
                maxLength={4}
                error={errors.last4}
                colors={colors}
            />

            <FormField
                label="Límite de Crédito"
                value={creditLimit}
                onChangeText={setCreditLimit}
                placeholder="0.00"
                keyboardType="decimal-pad"
                colors={colors}
            />

            <View style={{ flexDirection: 'row', gap: 12 }}>
                <FormField
                    label="Vencimiento"
                    value={expiryDate}
                    onChangeText={(t: string) => {
                        let val = t.replace(/[^0-9]/g, '');
                        if (val.length > 2) val = val.slice(0, 2) + '/' + val.slice(2, 4);
                        setExpiryDate(val.slice(0, 5));
                        if (errors.expiryDate) setErrors(prev => ({ ...prev, expiryDate: '' }));
                    }}
                    placeholder="MM/YY"
                    keyboardType="number-pad"
                    maxLength={5}
                    style={{ flex: 1 }}
                    error={errors.expiryDate}
                    colors={colors}
                />
                <FormField
                    label="Interés (CAT %)"
                    value={interestRate}
                    onChangeText={(t: string) => {
                        const val = t.replace(/[^0-9]/g, '').slice(0, 3);
                        setInterestRate(val);
                        if (errors.interestRate) setErrors(prev => ({ ...prev, interestRate: '' }));
                    }}
                    placeholder="000"
                    keyboardType="number-pad"
                    maxLength={3}
                    style={{ flex: 1 }}
                    error={errors.interestRate}
                    colors={colors}
                />
            </View>

            <View style={{ flexDirection: 'row', gap: 12 }}>
                <FormField
                    label="Día de Corte"
                    value={cutoffDay}
                    onChangeText={(t: string) => {
                        setCutoffDay(t.replace(/[^0-9]/g, '').slice(0, 2));
                        if (errors.cutoffDay) setErrors(prev => ({ ...prev, cutoffDay: '' }));
                    }}
                    placeholder="15"
                    keyboardType="number-pad"
                    maxLength={2}
                    style={{ flex: 1 }}
                    error={errors.cutoffDay}
                    colors={colors}
                />
                <FormField
                    label="Día de Pago"
                    value={paymentDueDay}
                    onChangeText={(t: string) => {
                        setPaymentDueDay(t.replace(/[^0-9]/g, '').slice(0, 2));
                        if (errors.paymentDueDay) setErrors(prev => ({ ...prev, paymentDueDay: '' }));
                    }}
                    placeholder="5"
                    keyboardType="number-pad"
                    maxLength={2}
                    style={{ flex: 1 }}
                    error={errors.paymentDueDay}
                    colors={colors}
                />
            </View>

            {/* Color Swatches */}
            <Text style={[s.label, { color: colors.textSecondary, marginBottom: 10 }]}>Color de Tarjeta</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
                {COLORS.map(c => {
                    const def = COLOR_DEFINITIONS[c.key];
                    return (
                        <TouchableOpacity
                            key={c.key}
                            onPress={() => setColor(c.key)}
                            style={{
                                width: 38, height: 38, borderRadius: 19,
                                overflow: 'hidden',
                                borderWidth: color === c.key ? 3 : 1,
                                borderColor: color === c.key ? colors.textPrimary : colors.border,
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
                <TouchableOpacity onPress={handleClose} style={[s.btnOutline, { borderColor: colors.border }]}>
                    <Text style={{ color: colors.textMuted, fontWeight: 'bold', fontSize: 15 }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={!alias.trim() || last4.length !== 4 || loading}
                    style={[
                        s.btnPrimary,
                        { backgroundColor: colors.textPrimary },
                        (!alias.trim() || last4.length !== 4 || loading) && { opacity: 0.4 }
                    ]}
                >
                    {loading ? <ActivityIndicator color={colors.background} /> : (
                        <Text style={{ color: colors.background, fontWeight: 'bold', fontSize: 15 }}>
                            {initialData ? "Guardar Cambios" : "Agregar Tarjeta"}
                        </Text>
                    )}
                </TouchableOpacity>
            </View>
        </Modal>
    );
}

const FormField = ({ label, error, style, colors, ...props }: any) => (
    <View style={[{ marginBottom: 16 }, style]}>
        <Text style={[s.label, { color: colors.textSecondary }]}>{label}</Text>
        <TextInput
            {...props}
            placeholderTextColor={colors.textMuted}
            style={[
                s.input,
                { backgroundColor: colors.background, color: colors.textPrimary, borderColor: colors.border },
                error ? { borderColor: '#F43F5E', borderWidth: 2 } : null,
                props.inputStyle
            ]}
        />
        {error ? (
            <Text style={{ color: '#F43F5E', fontSize: 11, fontWeight: 'bold', marginTop: 4, marginLeft: 4 }}>
                {error}
            </Text>
        ) : null}
    </View>
);

const s = StyleSheet.create({
    errorBox: { backgroundColor: 'rgba(239,68,68,0.15)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', borderRadius: 12, padding: 12, marginBottom: 16 },
    errorText: { color: '#F87171', fontSize: 14, fontWeight: '500' },
    label: { fontSize: 13, fontWeight: '600', marginBottom: 6, marginLeft: 4 },
    input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, height: 48, paddingVertical: 0, fontSize: 16 },

    netPill: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1 },
    netPillText: { fontSize: 12, fontWeight: 'bold' },

    btnOutline: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
    btnPrimary: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
});
