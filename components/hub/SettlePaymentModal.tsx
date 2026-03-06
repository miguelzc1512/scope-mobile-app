import * as React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Modal } from '../ui/Modal';
import { formatCurrency } from '../../utils/currency';

interface SettlePaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    memberName: string;
    maxAmount: number;
    direction: 'owe' | 'receive'; // 'owe' = you pay them, 'receive' = they pay you
    onSettle: (amount: number) => void;
}

export function SettlePaymentModal({ isOpen, onClose, memberName, maxAmount, direction, onSettle }: SettlePaymentModalProps) {
    const [amount, setAmount] = React.useState('');

    const handleSettle = () => {
        const numAmount = parseFloat(amount);
        if (isNaN(numAmount) || numAmount <= 0) {
            Alert.alert('Monto inválido', 'Ingresa un monto mayor a 0.');
            return;
        }
        if (numAmount > maxAmount) {
            Alert.alert('Monto excedido', `El monto máximo es ${formatCurrency(maxAmount)}.`);
            return;
        }
        onSettle(numAmount);
        setAmount('');
        onClose();
    };

    const handleQuickAmount = (pct: number) => {
        const val = Math.round(maxAmount * pct * 100) / 100;
        setAmount(val.toString());
    };

    React.useEffect(() => {
        if (!isOpen) setAmount('');
    }, [isOpen]);

    const label = direction === 'owe'
        ? `Le pagas a ${memberName}`
        : `${memberName} te paga`;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Saldar Cuenta">
            <View style={s.container}>
                {/* Header info */}
                <View style={s.infoCard}>
                    <Text style={s.directionLabel}>{label}</Text>
                    <Text style={[
                        s.maxAmount,
                        direction === 'owe' ? { color: '#F87171' } : { color: '#34D399' }
                    ]}>
                        Pendiente: {formatCurrency(maxAmount)}
                    </Text>
                </View>

                {/* Amount input */}
                <View style={s.inputSection}>
                    <Text style={s.inputLabel}>MONTO A SALDAR</Text>
                    <View style={s.inputRow}>
                        <Text style={s.currency}>$</Text>
                        <TextInput
                            style={s.input}
                            value={amount}
                            onChangeText={setAmount}
                            placeholder="0.00"
                            placeholderTextColor="#3F3F46"
                            keyboardType="decimal-pad"
                            autoFocus
                        />
                    </View>
                </View>

                {/* Quick amounts */}
                <View style={s.quickRow}>
                    {[0.25, 0.5, 0.75, 1].map((pct) => (
                        <TouchableOpacity
                            key={pct}
                            style={s.quickBtn}
                            onPress={() => handleQuickAmount(pct)}
                        >
                            <Text style={s.quickBtnText}>
                                {pct === 1 ? 'Todo' : `${pct * 100}%`}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Settle button */}
                <TouchableOpacity
                    style={[
                        s.settleBtn,
                        (!amount || parseFloat(amount) <= 0) && { opacity: 0.4 }
                    ]}
                    onPress={handleSettle}
                    disabled={!amount || parseFloat(amount) <= 0}
                >
                    <Text style={s.settleBtnText}>CONFIRMAR PAGO</Text>
                </TouchableOpacity>
            </View>
        </Modal>
    );
}

const s = StyleSheet.create({
    container: {
        paddingTop: 16,
        gap: 24,
    },
    infoCard: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
        alignItems: 'center',
        gap: 8,
    },
    directionLabel: {
        color: '#A1A1AA',
        fontSize: 12,
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    maxAmount: {
        fontSize: 28,
        fontWeight: '900',
        letterSpacing: -1,
    },
    inputSection: {
        gap: 12,
    },
    inputLabel: {
        color: '#71717A',
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 2,
        paddingLeft: 4,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 20,
        paddingHorizontal: 24,
        paddingVertical: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    currency: {
        color: '#FFFFFF',
        fontSize: 28,
        fontWeight: '900',
        marginRight: 8,
    },
    input: {
        flex: 1,
        color: '#FFFFFF',
        fontSize: 28,
        fontWeight: '900',
        padding: 0,
    },
    quickRow: {
        flexDirection: 'row',
        gap: 10,
    },
    quickBtn: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        paddingVertical: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    quickBtnText: {
        color: '#A1A1AA',
        fontSize: 11,
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    settleBtn: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        paddingVertical: 18,
        alignItems: 'center',
        marginTop: 8,
    },
    settleBtnText: {
        color: '#000000',
        fontSize: 12,
        fontWeight: '900',
        letterSpacing: 2,
    },
});
