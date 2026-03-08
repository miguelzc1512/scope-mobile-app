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
import { Plus, Users, ArrowUpRight, ArrowDownLeft, Eye, EyeOff, Search } from 'lucide-react-native';
import { useState } from 'react';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { useColorScheme } from 'nativewind';
import { Colors } from '../../utils/theme';
import { CreateGroupModal } from '../../components/hub/CreateGroupModal';
import { AllGroupsModal } from '../../components/hub/AllGroupsModal';
import { AddActionModal } from '../../components/hub/AddActionModal';
import { SelectGroupModal } from '../../components/hub/SelectGroupModal';
import { AddExpenseModal } from '../../components/hub/AddExpenseModal';

const MOCK_GROUPS = [
    { id: 'g0', name: 'Prueba', amount: 0, avatar: '#FACC15', type: 'Viaje' },
    { id: 'g1', name: 'Familia', amount: 4550, avatar: 'https://i.pravatar.cc/100?img=11', type: 'Hogar' },
    { id: 'g2', name: 'Viaje Cancún', amount: 3200, avatar: 'https://i.pravatar.cc/100?img=12', type: 'Viaje' },
    { id: 'g3', name: 'Roomies', amount: 1300, avatar: 'https://i.pravatar.cc/100?img=33', type: 'Hogar' },
    { id: 'g4', name: 'Oficina', amount: 2800, avatar: '#14B8A6', type: 'Trabajo' },
    { id: 'g5', name: 'Gym Bros', amount: 0, avatar: '#000000', type: 'Personal' },
];

export default function HubScreen() {
    const router = useRouter();
    const { isGhostMode, toggleGhostMode } = useAppStore();
    const insets = useSafeAreaInsets();
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';
    const theme = isDark ? Colors.dark : Colors.light;
    const [groups, setGroups] = useState(MOCK_GROUPS);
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

    const handleItemClick = (item: any) => {
        setSelectedCommitment(item);
        setShowDetailModal(true);
    };

    const handlePayPress = (groupCount: number) => {
        if (groupCount === 1) {
            router.push(`/groups/${MOCK_GROUPS[0].id}`);
        } else {
            setShowSettleModal(true);
        }
    };

    return (
        <View className="flex-1 bg-background">

            {/* Header Liquid Glass idéntico al Dashboard */}
            <View
                style={{ paddingTop: Platform.OS === 'android' ? 32 : insets.top }}
                className="absolute top-0 left-0 right-0 z-10 flex-row items-center justify-between px-4 pb-4"
                pointerEvents="box-none"
            >
                <LiquidGlass
                    intensity={100}
                    tint={"systemThinMaterialDark"}
                    borderRadius={32}
                    className="flex-row items-center px-8 h-[64px] gap-2"
                >
                    <Text className="text-2xl font-extrabold text-primary tracking-tight">The Hub</Text>
                </LiquidGlass>

                <LiquidGlass
                    intensity={100}
                    tint={"systemThinMaterialDark"}
                    borderRadius={32}
                    className="flex-row items-center gap-6 rounded-full px-6 h-[64px]"
                >
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                        onPress={() => toggleGhostMode()}
                    >
                        {isGhostMode ? <EyeOff color={theme.textPrimary} size={20} /> : <Eye color={theme.textPrimary} size={20} />}
                    </TouchableOpacity>
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-surface-hover items-center justify-center"
                        onPress={() => setShowAddAction(true)}
                    >
                        <Plus color={theme.textPrimary} size={20} />
                    </TouchableOpacity>
                </LiquidGlass>
            </View>

            <ScrollView
                contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100, paddingTop: insets.top + 100 }}
                showsVerticalScrollIndicator={false}
            >
                {/* Contenido que estaba en ListHeaderComponent */}
                <View className="mb-6">
                    {/* Grupos Activos - Modern Horizontal Scroll */}
                    <View className="mb-8">
                        <View className="flex-row justify-between items-center mb-5 px-1">
                            <Text className="text-secondary font-black text-[10px] uppercase tracking-[2px]">Grupos Activos</Text>
                            <TouchableOpacity onPress={() => setShowAllGroups(true)}>
                                <Text className="text-primary font-bold text-[10px] uppercase tracking-wider">Ver Todos</Text>
                            </TouchableOpacity>
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-2 px-2">
                            <TouchableOpacity
                                className="items-center mr-6"
                                onPress={() => setShowCreateModal(true)}
                            >
                                <View className="w-16 h-16 rounded-full border-2 border-dashed border-zinc-800 items-center justify-center mb-2 bg-zinc-900/50">
                                    <Plus color="#52525B" size={24} />
                                </View>
                                <Text className="text-[10px] text-zinc-500 font-bold">NUEVO</Text>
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
                                    <View className="w-16 h-16 rounded-full border-2 border-zinc-800 p-0.5 mb-2">
                                        <View className="w-full h-full rounded-full bg-zinc-900 overflow-hidden border border-zinc-700/50">
                                            {group.avatar.startsWith('#') ? (
                                                <View style={{ width: '100%', height: '100%', backgroundColor: group.avatar }} />
                                            ) : (
                                                <Image source={{ uri: group.avatar }} className="w-full h-full opacity-90" />
                                            )}
                                        </View>
                                    </View>
                                    <Text className="text-[10px] text-zinc-300 font-bold uppercase tracking-tighter">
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
                                <Text className="text-secondary font-black text-xs uppercase tracking-[3px]">Debes</Text>
                            </View>
                            <View className="flex-row items-baseline">
                                <Text className="text-6xl font-black text-rose-400 tracking-tighter">
                                    {isGhostMode ? '••••' : formatCurrency(9050).split('.')[0]}
                                </Text>
                                <Text className="text-2xl font-black text-rose-400/50 mb-1 ml-1">
                                    {isGhostMode ? '' : '.00'}
                                </Text>
                            </View>
                            <View className="mt-10 flex-row items-center justify-between border-t border-border pt-8">
                                <View>
                                    <Text className="text-secondary text-[10px] font-black uppercase tracking-[2px]">Saldo Pendiente</Text>
                                </View>
                                <TouchableOpacity
                                    className="bg-primary px-8 py-4 rounded-[20px] shadow-2xl"
                                    onPress={() => handlePayPress(MOCK_GROUPS.length)}
                                >
                                    <Text className="text-background text-[10px] font-black uppercase tracking-[1px]">PAGAR AHORA</Text>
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
                                <Text className="text-secondary font-black text-xs uppercase tracking-[3px]">Te deben</Text>
                            </View>
                            <View className="flex-row items-baseline">
                                <Text className="text-6xl font-black text-emerald-400 tracking-tighter">
                                    {isGhostMode ? '••••' : formatCurrency(2500).split('.')[0]}
                                </Text>
                                <Text className="text-2xl font-black text-emerald-400/50 mb-1 ml-1">
                                    {isGhostMode ? '' : '.00'}
                                </Text>
                            </View>
                            <View className="mt-10 flex-row items-center justify-between border-t border-border pt-8">
                                <View>
                                    <Text className="text-secondary text-[10px] font-black uppercase tracking-[2px]">Pendiente de cobro</Text>
                                </View>
                                <View className="bg-emerald-500 px-8 py-4 rounded-[20px] shadow-2xl">
                                    <Text className="text-black text-[10px] font-black uppercase tracking-[1px]">COBRAR</Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    </View>

                </View>
            </ScrollView>
            <ReceivableModal
                isOpen={showReceivableModal}
                onClose={() => setShowReceivableModal(false)}
                groups={groups.map(g => ({ ...g, receivable: Math.round(g.amount * 0.3) }))}
            />
            <SettleUpModal
                isOpen={showSettleModal}
                onClose={() => setShowSettleModal(false)}
                groups={groups}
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
                onSave={(newGroup) => {
                    setGroups(prev => [newGroup, ...prev]);
                }}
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
                    setTimeout(() => setShowCreateModal(true), 500);
                }}
                onAddExpense={() => {
                    setShowAddAction(false);
                    setTimeout(() => setShowSelectGroup(true), 500);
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

            <AddExpenseModal
                isOpen={showAddExpense}
                onClose={() => {
                    setShowAddExpense(false);
                    setSelectedGroupForExpense(null);
                }}
                groupName={selectedGroupForExpense?.name || ''}
                members={[]} // Assuming members would be fetched based on group ID
                onSave={(data) => {
                    console.log('Expense saved for hub:', data);
                    setShowAddExpense(false);
                    setSelectedGroupForExpense(null);
                }}
            />
        </View>
    );
}
