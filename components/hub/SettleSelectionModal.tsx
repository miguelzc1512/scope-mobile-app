import * as React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Modal } from '../ui/Modal';
import { formatCurrency } from '../../utils/currency';
import { ChevronRight, ArrowRight } from 'lucide-react-native';
import { GroupMember } from '../../types';

interface Debt {
    from: string;
    to: string;
    amount: number;
}

interface SettleSelectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    debts: Debt[];
    members: GroupMember[];
    myUid: string;
    onSelectDebt: (member: GroupMember, amount: number, direction: 'owe' | 'receive') => void;
}

export function SettleSelectionModal({ isOpen, onClose, debts, members, myUid, onSelectDebt }: SettleSelectionModalProps) {

    const myRelevantDebts = React.useMemo(() => {
        return debts.filter(d => d.from === myUid || d.to === myUid);
    }, [debts, myUid]);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="¿Con quién saldamos?" description="Selecciona una deuda para liquidar">
            <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
                <View style={s.list}>
                    {myRelevantDebts.length === 0 ? (
                        <View style={s.empty}>
                            <Text style={s.emptyText}>No tienes deudas pendientes</Text>
                        </View>
                    ) : (
                        myRelevantDebts.map((debt, idx) => {
                            const iOwe = debt.from === myUid;
                            const otherUid = iOwe ? debt.to : debt.from;
                            const member = members.find(m => m.id === otherUid);
                            if (!member) return null;

                            return (
                                <TouchableOpacity
                                    key={`${otherUid}-${idx}`}
                                    activeOpacity={0.7}
                                    style={s.item}
                                    onPress={() => {
                                        onSelectDebt(member, debt.amount, iOwe ? 'owe' : 'receive');
                                        onClose();
                                    }}
                                >
                                    <View style={s.avatarContainer}>
                                        <Text style={s.avatarText}>{member.initials || member.name[0]}</Text>
                                    </View>

                                    <View style={s.details}>
                                        <Text style={s.memberName}>{member.name}</Text>
                                        <Text style={[s.directionLabel, iOwe ? s.oweLabel : s.receiveLabel]}>
                                            {iOwe ? 'Le debes' : 'Te debe'}
                                        </Text>
                                    </View>

                                    <View style={s.amountContainer}>
                                        <Text style={[s.amount, iOwe ? s.oweAmount : s.receiveAmount]}>
                                            {formatCurrency(debt.amount)}
                                        </Text>
                                        <ChevronRight size={16} color="#3F3F46" />
                                    </View>
                                </TouchableOpacity>
                            );
                        })
                    )}
                </View>
            </ScrollView>
        </Modal>
    );
}

const s = StyleSheet.create({
    scroll: {
        maxHeight: 400,
        marginTop: 16,
    },
    list: {
        gap: 12,
        paddingBottom: 20,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    avatarContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    avatarText: {
        color: '#FFFFFF',
        fontWeight: '900',
        fontSize: 14,
    },
    details: {
        flex: 1,
        gap: 2,
    },
    memberName: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '900',
    },
    directionLabel: {
        fontSize: 9,
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    oweLabel: {
        color: '#F87171',
    },
    receiveLabel: {
        color: '#34D399',
    },
    amountContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    amount: {
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: -0.5,
    },
    oweAmount: {
        color: '#F87171',
    },
    receiveAmount: {
        color: '#34D399',
    },
    empty: {
        padding: 60,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        color: '#71717A',
        fontSize: 13,
        fontWeight: '700',
        textAlign: 'center',
        opacity: 0.8,
    }
});
