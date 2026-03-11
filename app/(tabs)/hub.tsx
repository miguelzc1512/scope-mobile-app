import * as React from 'react';
import { View, Text, FlatList, ScrollView, Platform, Image, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LiquidGlass } from '../../components/ui/LiquidGlass';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { CommitmentItem } from '../../components/commitments/CommitmentItem';
import { CommitmentDetailModal } from '../../components/commitments/CommitmentDetailModal';
import { SettleUpModal } from '../../components/hub/SettleUpModal';
import { ReceivableModal } from '../../components/hub/ReceivableModal';
import { Plus, Users, ArrowUpRight, ArrowDownLeft, Eye, EyeOff, Search, Lock } from 'lucide-react-native';
import { useState, useEffect, useMemo } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase/firebase';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { useTheme } from '../../context/ThemeContext';
import { CreateGroupModal } from '../../components/hub/CreateGroupModal';
import { AllGroupsModal } from '../../components/hub/AllGroupsModal';
import { AddActionModal } from '../../components/hub/AddActionModal';
import { SelectGroupModal } from '../../components/hub/SelectGroupModal';
import { AddExpenseModal } from '../../components/hub/AddExpenseModal';
import { PLAN_LIMITS } from '../../utils/planLimits';
import { PremiumFeatureModal } from '../../components/ui/PremiumFeatureModal';

// Mocks removed

export default function HubScreen() {
    const router = useRouter();
    const { isGhostMode, toggleGhostMode, groups, user, currentPlan } = useAppStore();
    const insets = useSafeAreaInsets();
    const { colors, isDark } = useTheme();

    // Calculated balances via real-time transactions
    const myUid = user?.uid || '';

    const [allTransactions, setAllTransactions] = useState<any[]>([]);

    useEffect(() => {
        if (!myUid) return;
        const q = query(collection(db, 'shared_transactions'), where('members', 'array-contains', myUid));
        const unsub = onSnapshot(q, (snapshot) => {
            const txs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setAllTransactions(txs);
        });
        return () => unsub();
    }, [myUid]);

    const groupBalances = useMemo(() => {
        const balancesByGroup: Record<string, number> = {};

        // Initialize
        groups.forEach(g => balancesByGroup[g.id] = 0);

        allTransactions.forEach(exp => {
            const gid = exp.groupId;
            if (!gid) return;
            // Evitar grupos eliminados o inactivos
            if (balancesByGroup[gid] === undefined) return;

            // My share of the cost (I owe this)
            const myShare = Number(exp.splits?.[myUid] || 0);
            balancesByGroup[gid] -= myShare;

            // If I paid, I get back the total
            if (exp.paidById === myUid) {
                balancesByGroup[gid] += Number(exp.totalPaid) || 0;
            }
        });

        Object.keys(balancesByGroup).forEach(gid => {
            balancesByGroup[gid] = Math.round(balancesByGroup[gid] * 100) / 100;
        });

        return balancesByGroup;
    }, [allTransactions, groups, myUid]);

    const debtTotal = useMemo(() => {
        return Object.values(groupBalances).reduce((sum, bal) => sum + (bal < 0 ? Math.abs(bal) : 0), 0);
    }, [groupBalances]);

    const receivableTotal = useMemo(() => {
        return Object.values(groupBalances).reduce((sum, bal) => sum + (bal > 0 ? bal : 0), 0);
    }, [groupBalances]);

    const groupsWithBalances = useMemo(() => {
        return groups.map(g => {
            const bal = groupBalances[g.id] || 0;
            return {
                ...g,
                receivable: bal > 0 ? bal : 0,
                debt: bal < 0 ? Math.abs(bal) : 0
            };
        });
    }, [groups, groupBalances]);

    const receivableGroups = groupsWithBalances.filter(g => g.receivable > 0).map(g => ({ ...g, amount: g.receivable }));
    const debtGroups = groupsWithBalances.filter(g => g.debt > 0).map(g => ({ ...g, amount: g.debt }));

    const [showSettleModal, setShowSettleModal] = useState(false);
    const [showReceivableModal, setShowReceivableModal] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showAllGroups, setShowAllGroups] = useState(false);
    const [showAddAction, setShowAddAction] = useState(false);
    const [showSelectGroup, setShowSelectGroup] = useState(false);
    const [showAddExpense, setShowAddExpense] = useState(false);
    const [selectedGroupForExpense, setSelectedGroupForExpense] = useState<any>(null);
    const [selectedCommitment, setSelectedCommitment] = useState<any>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showPremiumModal, setShowPremiumModal] = useState(false);

    const handleItemClick = (item: any) => {
        setSelectedCommitment(item);
        setShowDetailModal(true);
    };

    const handlePayPress = () => {
        setShowSettleModal(true);
    };

    const handleCreateGroupPress = () => {
        const limit = PLAN_LIMITS[currentPlan].maxGroups;
        if (groups.length >= limit) {
            setShowPremiumModal(true);
        } else {
            setShowCreateModal(true);
        }
    };

    return (
        <View style={{ backgroundColor: colors.background }} className="flex-1">

            {/* Header Liquid Glass idéntico al Dashboard */}
            <View
                style={{ paddingTop: Platform.OS === 'android' ? 32 : insets.top }}
                className="absolute top-0 left-0 right-0 z-10 flex-row items-center justify-between px-4 pb-4"
                pointerEvents="box-none"
            >
                <LiquidGlass
                    intensity={100}
                    tint={isDark ? "systemThinMaterialDark" : "light"}
                    borderRadius={32}
                    className="flex-row items-center px-8 h-[64px]"
                >
                    <Text style={{ color: colors.textPrimary }} className="text-2xl font-extrabold tracking-tight">The Hub</Text>
                </LiquidGlass>

                <LiquidGlass
                    intensity={100}
                    tint={isDark ? "systemThinMaterialDark" : "light"}
                    borderRadius={32}
                    className="flex-row items-center gap-6 rounded-full px-6 h-[64px]"
                >
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                        onPress={() => toggleGhostMode()}
                    >
                        {isGhostMode ? <EyeOff color={colors.textPrimary} size={20} /> : <Eye color={colors.textPrimary} size={20} />}
                    </TouchableOpacity>
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                        onPress={() => setShowAddAction(true)}
                    >
                        <Plus color={colors.textPrimary} size={20} />
                    </TouchableOpacity>
                </LiquidGlass>
            </View>

            <ScrollView
                contentContainerStyle={{ paddingBottom: 100, paddingTop: insets.top + 100 }}
                showsVerticalScrollIndicator={false}
            >
                {/* Contenido principal con padding horizontal personalizado */}
                <View className="px-5">
                    {/* Grupos Activos - Modern Horizontal Scroll */}
                    <View className="mb-8">
                        <View className="flex-row justify-between items-center mb-5 px-1">
                            <Text style={{ color: colors.textPrimary }} className="text-[10px] font-black uppercase tracking-[2px]">Grupos Activos</Text>
                            <TouchableOpacity onPress={() => setShowAllGroups(true)}>
                                <Text style={{ color: colors.textPrimary }} className="text-[10px] font-bold uppercase tracking-wider">Ver Todos</Text>
                            </TouchableOpacity>
                        </View>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            className="-mx-5 px-5"
                        >
                            <TouchableOpacity
                                className="items-center mr-6"
                                onPress={handleCreateGroupPress}
                            >
                                <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="w-16 h-16 rounded-full border-2 border-dashed items-center justify-center mb-2">
                                    {groups.length >= PLAN_LIMITS[currentPlan].maxGroups ? (
                                        <Lock color={colors.textMuted} size={24} />
                                    ) : (
                                        <Plus color={colors.textMuted} size={24} />
                                    )}
                                </View>
                                <Text style={{ color: isDark ? '#FFFFFF' : colors.textSecondary }} className="text-[10px] font-bold">NUEVO</Text>
                            </TouchableOpacity>

                            {groups.map((group, i) => (
                                <TouchableOpacity
                                    key={group.id}
                                    className="items-center mr-6"
                                    onPress={() => router.push({
                                        pathname: `/groups/${group.id}`,
                                        params: { name: group.name, type: group.type || 'Grupo', avatar: group.avatar }
                                    })}
                                >
                                    <View className="w-16 h-16 rounded-full border-2 border-border p-0.5 mb-2">
                                        <View className="w-full h-full rounded-full bg-surface overflow-hidden">
                                            {group.avatar?.startsWith('#') ? (
                                                <View style={{ width: '100%', height: '100%', backgroundColor: group.avatar }} />
                                            ) : group.avatar ? (
                                                <Image source={{ uri: group.avatar }} className="w-full h-full opacity-90" />
                                            ) : (
                                                <View style={{ width: '100%', height: '100%', backgroundColor: '#6366f1' }} />
                                            )}
                                        </View>
                                    </View>
                                    <Text style={{ color: colors.textPrimary }} className="text-[10px] font-bold uppercase tracking-tighter">
                                        {group.name}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    {/* Balances Detallados - Ahora como foco principal y MÁS GRANDES */}
                    <View className="gap-6 mb-10">
                        <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={() => setShowSettleModal(true)}
                            className="bg-surface border border-border p-10 rounded-[40px] shadow-2xl"
                        >
                            <View className="flex-row items-center mb-6">
                                <View className="bg-rose-500/20 p-3 rounded-2xl mr-4">
                                    <ArrowDownLeft color="#F43F5E" size={20} />
                                </View>
                                <Text style={{ color: colors.textPrimary }} className="font-black text-xs uppercase tracking-[3px]">Debes</Text>
                            </View>
                            <View className="flex-row items-baseline">
                                <Text className="text-6xl font-black text-rose-400 tracking-tighter">
                                    {isGhostMode ? '••••' : formatCurrency(debtTotal).split('.')[0]}
                                </Text>
                                <Text className="text-2xl font-black text-rose-400/50 mb-1 ml-1">
                                    {isGhostMode ? '' : `.${formatCurrency(debtTotal).split('.')[1] || '00'}`}
                                </Text>
                            </View>
                            <View className="mt-10 flex-row items-center justify-between border-t border-border pt-8 -mr-4">
                                <View style={{ flex: 1, paddingRight: 8 }}>
                                    <Text style={{ color: colors.textPrimary }} className="text-[13px] font-black uppercase tracking-[1px]">Saldo Pendiente</Text>
                                </View>
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    style={{ backgroundColor: '#F43F5E' }}
                                    className="px-5 py-4 rounded-[20px] shadow-2xl"
                                    onPress={() => handlePayPress()}
                                >
                                    <Text style={{ color: 'white' }} className="text-[10px] font-black uppercase tracking-[1px]">PAGAR AHORA</Text>
                                </TouchableOpacity>
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                            className="bg-surface border border-border p-10 rounded-[40px]"
                            activeOpacity={0.95}
                            onPress={() => setShowReceivableModal(true)}
                        >
                            <View className="flex-row items-center mb-6">
                                <View className="bg-emerald-500/20 p-3 rounded-2xl mr-4">
                                    <ArrowUpRight color="#10B981" size={20} />
                                </View>
                                <Text style={{ color: colors.textPrimary }} className="font-black text-xs uppercase tracking-[3px]">Te deben</Text>
                            </View>
                            <View className="flex-row items-baseline">
                                <Text className="text-6xl font-black text-emerald-400 tracking-tighter">
                                    {isGhostMode ? '••••' : formatCurrency(receivableTotal).split('.')[0]}
                                </Text>
                                <Text className="text-2xl font-black text-emerald-400/50 mb-1 ml-1">
                                    {isGhostMode ? '' : `.${formatCurrency(receivableTotal).split('.')[1] || '00'}`}
                                </Text>
                            </View>
                            <View className="mt-10 flex-row items-center justify-between border-t border-border pt-8 -mr-4">
                                <View style={{ flex: 1, paddingRight: 8 }}>
                                    <Text style={{ color: colors.textPrimary }} className="text-[13px] font-black uppercase tracking-[1px]">Pendiente de cobro</Text>
                                </View>
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    className="bg-emerald-500 px-5 py-4 rounded-[20px] shadow-2xl"
                                    onPress={() => setShowReceivableModal(true)}
                                >
                                    <Text className="text-white text-[10px] font-black uppercase tracking-[1px]">COBRAR</Text>
                                </TouchableOpacity>
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>

            <ReceivableModal
                isOpen={showReceivableModal}
                onClose={() => setShowReceivableModal(false)}
                groups={receivableGroups}
            />
            <SettleUpModal
                isOpen={showSettleModal}
                onClose={() => setShowSettleModal(false)}
                groups={debtGroups}
            />
            <CommitmentDetailModal
                isOpen={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                commitment={selectedCommitment}
                onEdit={() => console.log('Edit Shared', selectedCommitment?.name)}
                onDelete={(id: string) => console.log('Delete Shared', id)}
            />

            <CreateGroupModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
            />

            <AllGroupsModal
                isOpen={showAllGroups}
                onClose={() => setShowAllGroups(false)}
                groups={groups}
            />

            <AddActionModal
                isOpen={showAddAction}
                onClose={() => setShowAddAction(false)}
                onAddGroup={() => {
                    setShowAddAction(false);
                    setTimeout(handleCreateGroupPress, 500);
                }}
                onAddExpense={() => {
                    setShowAddAction(false);
                    setTimeout(() => setShowSelectGroup(true), 500);
                }}
            />

            <AddExpenseModal
                isOpen={showAddExpense}
                onClose={() => {
                    setShowAddExpense(false);
                    setSelectedGroupForExpense(null);
                }}
                groupId={selectedGroupForExpense?.id || ''}
                members={selectedGroupForExpense?.membersDetail || []}
                onSave={(data: any) => {
                    if (selectedGroupForExpense) {
                        const group = groups.find(g => g.id === selectedGroupForExpense.id);
                        if (group) {
                            useAppStore.getState().updateGroup({
                                ...group,
                                expenses: [...(group.expenses || []), data]
                            });
                        }
                    }
                    setShowAddExpense(false);
                    setSelectedGroupForExpense(null);
                }}
            />

            <SelectGroupModal
                isOpen={showSelectGroup}
                onClose={() => setShowSelectGroup(false)}
                groups={groups}
                onSelect={(group) => {
                    setSelectedGroupForExpense(group);
                    setShowSelectGroup(false);
                    setTimeout(() => setShowAddExpense(true), 500);
                }}
            />

            <PremiumFeatureModal
                isOpen={showPremiumModal}
                onClose={() => setShowPremiumModal(false)}
                featureName="Grupos Compartidos"
                limitValue={PLAN_LIMITS[currentPlan].maxGroups}
            />
        </View>
    );
}
