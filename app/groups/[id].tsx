import * as React from 'react';
import { View, Text, ScrollView, Pressable, TouchableOpacity, Image, Platform, StyleSheet, Alert, Share, Animated as RNAnimated } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import {
    ChevronLeft,
    Trash2,
    Plane,
    Plus,
    X,
    Receipt,
    User,
    ArrowRight,
    PlusCircle,
    Copy,
    Share2,
    Edit3,
    Bell,
} from 'lucide-react-native';
import { LiquidGlass } from '../../components/ui/LiquidGlass';
import { Modal } from '../../components/ui/Modal';
import { AddExpenseModal } from '../../components/hub/AddExpenseModal';
import { EditGroupModal } from '../../components/hub/EditGroupModal';
import { ExpenseDetailModal } from '../../components/hub/ExpenseDetailModal';
import { SettlePaymentModal } from '../../components/hub/SettlePaymentModal';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import Swipeable from 'react-native-gesture-handler/Swipeable';

// --- Utility: Intelligent Contrast ---
const getContrastValue = (hexcolor: string) => {
    if (!hexcolor) return 0;
    const hex = hexcolor.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    return (r * 299 + g * 587 + b * 114) / 1000;
};

const getContrastColor = (bgColor: string, darkOverride?: string, lightOverride?: string) => {
    // If it's a URL, we assume dark for safety or could analyze, but default to white text
    if (bgColor?.startsWith('http')) return lightOverride || '#FFFFFF';
    const yiq = getContrastValue(bgColor);
    return yiq >= 128 ? (darkOverride || '#000000') : (lightOverride || '#FFFFFF');
};

const MOCK_MEMBER_DATA = [
    { id: '1', name: 'Tú', email: 'miguelzc1512@gmail.com', initials: 'M', role: 'owner' },
    { id: '2', name: 'admin', email: 'admin@gmail.com', initials: 'A', role: 'admin', status: 'A mano' },
];

const MOCK_EXPENSES = [
    {
        id: 'e1',
        name: 'iPhone MSI',
        duration: '12 MESES',
        paidBy: 'admin',
        totalPaid: 12000,
        type: 'owe',
        userAmount: 6000
    },
    {
        id: 'e2',
        name: 'Saldo restante',
        duration: '12 MESES',
        paidBy: 'Tú',
        totalPaid: 7500,
        type: 'receive',
        userAmount: 7500
    },
    {
        id: 'e4',
        name: 'Netflix anual',
        duration: '12 MESES',
        paidBy: 'Tú',
        totalPaid: 6000,
        type: 'receive',
        userAmount: 3000
    },
    {
        id: 'e3',
        name: 'vuelos',
        duration: '12 MESES',
        paidBy: 'Tú',
        totalPaid: 17000,
        type: 'paid',
        userAmount: 0
    },
];

export default function GroupDetailScreen() {
    const { id, name: paramName, type: paramType, avatar: paramAvatar } = useLocalSearchParams();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { isGhostMode } = useAppStore();
    const [members, setMembers] = React.useState(MOCK_MEMBER_DATA);
    const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
    const [isInviteModalOpen, setIsInviteModalOpen] = React.useState(false);
    const [selectedExpense, setSelectedExpense] = React.useState<any | null>(null);
    const [expenseToEdit, setExpenseToEdit] = React.useState<any | null>(null);
    const [idEditModalOpen, setIsEditModalOpen] = React.useState(false);
    const [expenses, setExpenses] = React.useState(MOCK_EXPENSES);
    const [settleModal, setSettleModal] = React.useState<{
        isOpen: boolean;
        memberName: string;
        maxAmount: number;
        direction: 'owe' | 'receive';
    }>({ isOpen: false, memberName: '', maxAmount: 0, direction: 'owe' });
    const [reminderCounts, setReminderCounts] = React.useState<Record<string, number>>({});
    const swipeableRefs = React.useRef<Record<string, any>>({});

    const handleSettle = (amount: number) => {
        const { direction, memberName } = settleModal;
        const expenseType = direction === 'owe' ? 'owe' : 'receive';
        let remaining = amount;

        setExpenses(prev => {
            const updated = prev.map(expense => {
                if (expense.type !== expenseType || remaining <= 0) return expense;

                if (expense.userAmount <= remaining) {
                    remaining -= expense.userAmount;
                    return { ...expense, userAmount: 0, type: 'paid' as const };
                } else {
                    const newAmount = expense.userAmount - remaining;
                    remaining = 0;
                    return { ...expense, userAmount: newAmount };
                }
            }).filter(e => e.userAmount > 0 || e.type === 'paid');

            // Add settlement record
            const settlementId = `s${Date.now()}`;
            const fromName = direction === 'owe' ? 'Tú' : memberName;
            const toName = direction === 'owe' ? memberName : 'Tú';
            const settlementEntry = {
                id: settlementId,
                name: `${fromName} le pagó a ${toName}`,
                duration: new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }),
                paidBy: fromName,
                totalPaid: amount,
                type: 'settlement' as const,
                userAmount: amount,
            };

            return [settlementEntry, ...updated];
        });
    };

    // Un grupo está saldado si NO hay gastos o si en la lógica real la suma de balances es 0. 
    // Para el mock, checkeamos si algún "member" tiene status diferente a "A mano" o si hay deudas en el historial.
    const isGroupSettled = React.useMemo(() => {
        // En este mock, si hay gastos en la lista, asumimos que hay actividad pendiente. 
        // Si queremos ser estrictos: todos los miembros deben estar "A mano".
        return expenses.length === 0;
    }, [expenses]);

    const handleDeleteMember = (member: typeof MOCK_MEMBER_DATA[0]) => {
        // Validación: Solo se puede eliminar si sus cuentas están saldadas ("A mano" o sin deudas activas)
        const isSettled = !member.status || member.status === 'A mano';

        if (!isSettled) {
            Alert.alert(
                "Cuentas Pendientes",
                `No puedes eliminar a ${member.name} hasta que sus deudas con el grupo estén completamente saldadas.`,
                [{ text: "Entendido", style: "cancel" }]
            );
            return;
        }

        Alert.alert(
            "Eliminar Miembro",
            `¿Estás seguro de que deseas eliminar a ${member.name} del grupo?`,
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Eliminar",
                    style: "destructive",
                    onPress: () => console.log('Eliminando miembro', member.id)
                }
            ]
        );
    };

    const handleEditExpense = (expense: any) => {
        setSelectedExpense(null);
        setExpenseToEdit(expense);
        setIsAddModalOpen(true);
    };

    const handleDeleteExpense = (expense: any) => {
        Alert.alert(
            "Eliminar Gasto",
            `¿Estás seguro de que quieres eliminar "${expense.name}"? Esta acción no se puede deshacer.`,
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Eliminar",
                    style: "destructive",
                    onPress: () => {
                        setExpenses(prev => prev.filter(e => e.id !== expense.id));
                        setSelectedExpense(null);
                    }
                }
            ]
        );
    };

    const handleDeleteGroup = () => {
        if (!isGroupSettled) {
            Alert.alert(
                "Grupo Bloqueado",
                "No puedes eliminar este grupo porque todavía existen gastos pendientes o saldos por liquidar entre los miembros.",
                [{ text: "Entendido", style: "cancel" }]
            );
            return;
        }

        Alert.alert(
            "Eliminar Grupo",
            "¿Estás 100% seguro de eliminar este grupo? Se perderá todo el historial y no se puede deshacer.",
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Eliminar Grupo",
                    style: "destructive",
                    onPress: () => {
                        console.log('Grupo eliminado');
                        router.back();
                    }
                }
            ]
        );
    };

    const renderRightActions = (member: typeof MOCK_MEMBER_DATA[0]) => {
        return (
            <TouchableOpacity
                style={s.deleteActionContainer}
                onPress={() => handleDeleteMember(member)}
            >
                <Trash2 color="#FFFFFF" size={20} />
            </TouchableOpacity>
        );
    };

    const renderLeftActions = (_member: typeof MOCK_MEMBER_DATA[0], _progress: RNAnimated.AnimatedInterpolation<number>, dragX: RNAnimated.AnimatedInterpolation<number>) => {
        // --- POLISHED MULTI-BLOB SLIME ---

        // 1. ANCHOR BLOB: Stays at edge, shrinks down
        const anchorScale = dragX.interpolate({
            inputRange: [0, 100],
            outputRange: [1, 0.5],
            extrapolate: 'clamp',
        });

        // 2. NECK: Stretches out
        const neckTranslateX = dragX.interpolate({
            inputRange: [0, 120],
            outputRange: [15, 55],
            extrapolate: 'clamp',
        });
        const neckScaleX = dragX.interpolate({
            inputRange: [0, 120],
            outputRange: [0.2, 4.5],
            extrapolate: 'clamp',
        });
        const neckScaleY = dragX.interpolate({
            inputRange: [0, 120],
            outputRange: [0.8, 0.2], // Much thinner for slime look
            extrapolate: 'clamp',
        });

        // 3. HEAD BLOB: Carries the Bell
        const headTranslateX = dragX.interpolate({
            inputRange: [0, 120],
            outputRange: [5, 110],
            extrapolate: 'clamp',
        });
        const headScale = dragX.interpolate({
            inputRange: [0, 40, 120],
            outputRange: [0.6, 1.1, 1.2],
            extrapolate: 'clamp',
        });

        const globalOpacity = dragX.interpolate({
            inputRange: [0, 15],
            outputRange: [0, 1],
            extrapolate: 'clamp',
        });

        const textOpacity = dragX.interpolate({
            inputRange: [0, 70, 100],
            outputRange: [0, 0, 1],
            extrapolate: 'clamp',
        });

        return (
            <View style={[s.reminderActionOuter, { overflow: 'visible' }]}>
                <View style={{ width: 180, height: 100, justifyContent: 'center', alignItems: 'flex-start' }}>
                    <RNAnimated.View style={{ opacity: globalOpacity }}>

                        {/* SLIME NECK */}
                        <RNAnimated.View
                            style={[
                                s.blob,
                                {
                                    backgroundColor: '#F59E0B',
                                    height: 36,
                                    transform: [
                                        { translateX: neckTranslateX },
                                        { scaleX: neckScaleX },
                                        { scaleY: neckScaleY }
                                    ],
                                    opacity: 0.9,
                                    left: -25
                                }
                            ]}
                        />

                        {/* ANCHOR BLOB */}
                        <RNAnimated.View
                            style={[
                                s.blob,
                                {
                                    backgroundColor: '#F59E0B',
                                    transform: [{ scale: anchorScale }],
                                    left: -25
                                }
                            ]}
                        />

                        {/* HEAD BLOB */}
                        <RNAnimated.View
                            style={[
                                s.blob,
                                s.blobShadow,
                                {
                                    backgroundColor: '#F59E0B',
                                    width: 56,
                                    height: 56,
                                    borderRadius: 28,
                                    left: -25,
                                    transform: [
                                        { translateX: headTranslateX },
                                        { scale: headScale }
                                    ]
                                }
                            ]}
                        >
                            <Bell color="#FFFFFF" size={26} fill="white" />

                            <RNAnimated.Text style={[s.reminderTextBadge, { opacity: textOpacity }]}>
                                RECORDAR
                            </RNAnimated.Text>
                        </RNAnimated.View>
                    </RNAnimated.View>
                </View>
            </View>
        );
    };

    const handleSwipeOpen = (direction: string, member: typeof MOCK_MEMBER_DATA[0]) => {
        if (direction === 'left') {
            // Close immediately
            swipeableRefs.current[member.id]?.close();

            const count = (reminderCounts[member.id] || 0) + 1;
            setReminderCounts(prev => ({ ...prev, [member.id]: count }));

            setTimeout(() => {
                if (count === 1) {
                    Alert.alert(
                        "Recordatorio Enviado 🔔",
                        `Listo, se le avisó a ${member.name} que te debe lana. ¡A ver si ya paga!`,
                        [{ text: "Sale" }]
                    );
                } else if (count === 2) {
                    Alert.alert(
                        "Segundo Recordatorio 🔔🔔",
                        `Ok ok, se le volvió a avisar a ${member.name}. Ya le llegaron 2 avisos... la presión social hace su trabajo. 😤`,
                        [{ text: "Eso" }]
                    );
                } else {
                    Alert.alert(
                        "Ya relájate 😅",
                        `Yo creo que ${member.name} ya se acordó... o te está evitando. De cualquier forma, ya no le mandamos más. 🫠`,
                        [{ text: "Ni modo" }]
                    );
                }
            }, 200);
        }
    };

    // Calculate per-member balances from expenses
    const getMemberBalance = (memberName: string) => {
        const totalOwe = expenses.filter(e => e.type === 'owe').reduce((sum, e) => sum + e.userAmount, 0);
        const totalReceive = expenses.filter(e => e.type === 'receive').reduce((sum, e) => sum + e.userAmount, 0);
        if (memberName === 'Tú') {
            return totalReceive - totalOwe; // positive = you're net positive (owed money)
        }
        // For other members: positive = they owe you
        return totalReceive - totalOwe;
    };

    // En un escenario real, buscaríamos el grupo por ID en una base de datos.
    // For now, read from search params (passed during navigation) with fallback to mock data.
    const defaultName = (paramName as string)
        || (id === 'g0' ? 'Prueba' : id === 'g2' ? 'vancouver' : id === 'g1' ? 'Familia' : 'Roomies');
    const defaultType = (paramType as string)
        || (id === 'g0' ? 'Viaje' : id === 'g2' ? 'Viaje' : 'Hogar');
    const defaultAvatar = (paramAvatar as string)
        || (id === 'g0' ? '#FACC15'
            : id === 'g2'
                ? 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=1000'
                : id === 'g1'
                    ? 'https://images.unsplash.com/photo-1511895426328-dc8714191300?q=80&w=1000'
                    : 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?q=80&w=1000');

    // Editable state — overrides defaults when user edits
    const [groupName, setGroupName] = React.useState(defaultName);
    const [groupType, setGroupType] = React.useState(defaultType);
    const [groupAvatar, setGroupAvatar] = React.useState(defaultAvatar);

    // Dynamic Colors based on background
    const isDarkTheme = React.useMemo(() => {
        if (groupAvatar?.startsWith('http')) return true;
        const color = groupAvatar || '#000000';
        return getContrastValue(color) < 128;
    }, [groupAvatar]);

    const themeColor = React.useMemo(() => {
        return groupAvatar?.startsWith('http') ? '#F59E0B' : groupAvatar;
    }, [groupAvatar]);

    const textColor = React.useMemo(() => getContrastColor(groupAvatar), [groupAvatar]);
    const subtextColor = React.useMemo(() => getContrastColor(groupAvatar, 'rgba(0,0,0,0.5)', 'rgba(255,255,255,0.5)'), [groupAvatar]);

    return (
        <View className="flex-1 bg-black">
            {/* Immersive Background Image or Color */}
            <View style={[StyleSheet.absoluteFill, groupAvatar.startsWith('#') && { backgroundColor: groupAvatar }]}>
                {!groupAvatar.startsWith('#') && (
                    <Image
                        source={{ uri: groupAvatar }}
                        style={[StyleSheet.absoluteFill, { alignSelf: 'center' }]}
                        resizeMode="cover"
                    />
                )}
                <BlurView
                    intensity={20}
                    tint="dark"
                    style={StyleSheet.absoluteFill}
                />
                <View
                    style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: 'rgba(0,0,0,0.5)' } // Adjusted dimming
                    ]}
                />
            </View>

            {/* Liquid Glass Header Section */}
            <View
                className="absolute top-0 left-0 right-0 z-50 px-6"
                style={{ paddingTop: insets.top + 12 }}
                pointerEvents="box-none"
            >
                <LiquidGlass
                    intensity={65}
                    tint={isDarkTheme ? 'dark' : 'light'}
                    className="flex-row items-center justify-between px-4 py-3 rounded-[32px] border border-white/10"
                >
                    <View className="flex-row items-center flex-1">
                        <Pressable
                            onPress={() => router.back()}
                            style={({ pressed }) => [
                                s.backButton,
                                { backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' },
                                pressed && { opacity: 0.7 }
                            ]}
                        >
                            <ChevronLeft color={textColor} size={22} />
                        </Pressable>

                        <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 border" style={{ backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', borderColor: isDarkTheme ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }}>
                            <Plane color={subtextColor} size={18} />
                        </View>

                        <View className="flex-1">
                            <Text className="text-lg font-black tracking-tight lowercase leading-5" style={{ color: textColor }}>
                                {groupName}
                            </Text>
                            <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: subtextColor }}>
                                {groupType}
                            </Text>
                        </View>
                    </View>

                    <Pressable
                        onPress={() => setIsEditModalOpen(true)}
                        style={({ pressed }) => [
                            s.deleteButton,
                            { backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' },
                            pressed && { opacity: 0.7 }
                        ]}
                    >
                        <Edit3 color={textColor} size={18} />
                    </Pressable>
                </LiquidGlass>
            </View>

            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    paddingHorizontal: 20,
                    paddingBottom: 120,
                    paddingTop: insets.top + 100
                }}
                showsVerticalScrollIndicator={false}
            >
                {/* Miembros del grupo Section */}
                <View className="mb-10">
                    <View className="flex-row justify-between items-center mb-5 px-1">
                        <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-[2.5px]">Miembros</Text>
                        <Pressable
                            onPress={() => setIsInviteModalOpen(true)}
                            className="flex-row items-center bg-zinc-900 px-4 py-2 rounded-2xl border border-zinc-800 active:opacity-70"
                        >
                            <Plus color="#E0E0E0" size={12} className="mr-1.5" />
                            <Text className="text-white text-[9px] font-black uppercase tracking-widest">Añadir</Text>
                        </Pressable>
                    </View>

                    <View>
                        {members.map((member) => {
                            const balance = getMemberBalance(member.name);
                            const owesYou = member.name !== 'Tú' && balance > 0;

                            return (
                                <Swipeable
                                    ref={(ref: any) => { swipeableRefs.current[member.id] = ref; }}
                                    key={member.id}
                                    renderRightActions={() => renderRightActions(member)}
                                    renderLeftActions={owesYou ? (progress, dragX) => renderLeftActions(member, progress, dragX) : undefined}
                                    friction={owesYou ? 3 : 2}
                                    leftThreshold={80}
                                    onSwipeableOpen={(direction) => handleSwipeOpen(direction, member)}
                                    containerStyle={{ marginBottom: 16, overflow: 'visible', zIndex: 10 }}
                                >
                                    <View className={`border rounded-[28px] flex-row items-center px-5 py-5 shadow-sm ${isDarkTheme ? 'bg-[#0A0A0A] border-zinc-800/80' : 'bg-white border-zinc-200'}`}>
                                        <View className={`w-12 h-12 rounded-full items-center justify-center mr-4 border ${isDarkTheme ? 'bg-zinc-900 border-zinc-800' : 'bg-zinc-100 border-zinc-200'}`}>
                                            <Text className="text-zinc-500 font-extrabold text-[13px]">{member.initials}</Text>
                                        </View>
                                        <View className="flex-1">
                                            <Text className={`font-black text-sm tracking-tight mb-1 ${isDarkTheme ? 'text-zinc-100' : 'text-zinc-900'}`}>{member.name}</Text>
                                            <Text className="text-zinc-500 text-[11px] font-medium">{member.email}</Text>
                                        </View>
                                        {member.name !== 'Tú' && (
                                            <View className={`flex-row items-center px-3 py-1.5 rounded-xl border ${balance === 0
                                                ? isDarkTheme ? 'bg-zinc-900/60 border-zinc-800/60' : 'bg-zinc-100 border-zinc-200'
                                                : balance > 0
                                                    ? 'bg-emerald-900/20 border-emerald-800/30'
                                                    : 'bg-rose-900/20 border-rose-800/30'
                                                }`}>
                                                <Text className={`text-[9px] font-black uppercase tracking-widest ${balance === 0
                                                    ? 'text-zinc-500'
                                                    : balance > 0
                                                        ? 'text-emerald-500'
                                                        : 'text-rose-500'
                                                    }`}>
                                                    {balance === 0
                                                        ? 'A mano'
                                                        : balance > 0
                                                            ? `Te debe ${formatCurrency(balance)}`
                                                            : `Le debes ${formatCurrency(Math.abs(balance))}`
                                                    }
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                </Swipeable>
                            );
                        })}
                    </View>
                </View>

                {/* Saldos Netos Section */}
                <View className="mb-12">
                    <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-[2.5px] mb-5 px-1">Saldos Netos</Text>
                    {(() => {
                        const totalOwe = expenses.filter(e => e.type === 'owe').reduce((sum, e) => sum + e.userAmount, 0);
                        const totalReceive = expenses.filter(e => e.type === 'receive').reduce((sum, e) => sum + e.userAmount, 0);

                        if (totalOwe === 0 && totalReceive === 0) {
                            return (
                                <LiquidGlass intensity={20} className="p-8 rounded-[32px] border border-zinc-900/50 bg-zinc-900/10 items-center justify-center">
                                    <Text className="text-zinc-500 text-[11px] font-bold text-center leading-5 uppercase tracking-tighter opacity-70">
                                        ¡Todos a mano! No hay deudas pendientes.
                                    </Text>
                                </LiquidGlass>
                            );
                        }

                        return (
                            <View style={{ gap: 12 }}>
                                {/* Per-member debts */}
                                {totalOwe > 0 && expenses.filter(e => e.type === 'owe' && e.userAmount > 0).map(expense => (
                                    <TouchableOpacity
                                        key={`owe-${expense.id}`}
                                        activeOpacity={0.85}
                                        onPress={() => setSettleModal({
                                            isOpen: true,
                                            memberName: expense.paidBy,
                                            maxAmount: expense.userAmount,
                                            direction: 'owe'
                                        })}
                                    >
                                        <LiquidGlass intensity={20} className="p-6 rounded-[28px] border border-zinc-900/50 bg-zinc-900/10">
                                            <View className="flex-row justify-between items-center">
                                                <View style={{ flex: 1 }}>
                                                    <Text className="text-zinc-500 text-[9px] font-black uppercase tracking-[2px] mb-1">Le debes a {expense.paidBy}</Text>
                                                    <Text className="text-zinc-300 text-[11px] font-medium">{expense.name}</Text>
                                                </View>
                                                <View className="items-end">
                                                    <Text className="text-rose-400 text-xl font-black tracking-tight">{formatCurrency(expense.userAmount)}</Text>
                                                    <Text className="text-zinc-600 text-[8px] font-black uppercase tracking-wider mt-1">Toca para saldar</Text>
                                                </View>
                                            </View>
                                        </LiquidGlass>
                                    </TouchableOpacity>
                                ))}

                                {totalReceive > 0 && expenses.filter(e => e.type === 'receive' && e.userAmount > 0).map(expense => (
                                    <TouchableOpacity
                                        key={`rec-${expense.id}`}
                                        activeOpacity={0.85}
                                        onPress={() => setSettleModal({
                                            isOpen: true,
                                            memberName: 'admin',
                                            maxAmount: expense.userAmount,
                                            direction: 'receive'
                                        })}
                                    >
                                        <LiquidGlass intensity={20} className="p-6 rounded-[28px] border border-emerald-900/20 bg-emerald-900/5">
                                            <View className="flex-row justify-between items-center">
                                                <View style={{ flex: 1 }}>
                                                    <Text className="text-emerald-700 text-[9px] font-black uppercase tracking-[2px] mb-1">Te debe</Text>
                                                    <Text className="text-zinc-300 text-[11px] font-medium">{expense.name}</Text>
                                                </View>
                                                <View className="items-end">
                                                    <Text className="text-emerald-400 text-xl font-black tracking-tight">{formatCurrency(expense.userAmount)}</Text>
                                                    <Text className="text-zinc-600 text-[8px] font-black uppercase tracking-wider mt-1">Toca para saldar</Text>
                                                </View>
                                            </View>
                                        </LiquidGlass>
                                    </TouchableOpacity>
                                ))}

                                {/* Net summary */}
                                <LiquidGlass intensity={20} className="p-6 rounded-[28px] border border-zinc-900/50 bg-zinc-900/10">
                                    <View className="flex-row justify-between items-center">
                                        <Text className="text-zinc-500 text-[11px] font-black uppercase tracking-wider">Balance Neto</Text>
                                        <Text className={`text-xl font-black tracking-tight ${totalReceive - totalOwe >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                            {totalReceive - totalOwe >= 0 ? '+' : ''}{formatCurrency(totalReceive - totalOwe)}
                                        </Text>
                                    </View>
                                </LiquidGlass>
                            </View>
                        );
                    })()}
                </View>

                {/* Todos los Gastos Section */}
                <View>
                    <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-[2.5px] mb-6 px-1">Historial de Gastos</Text>

                    {expenses.map((expense) => (
                        <Pressable
                            key={expense.id}
                            onPress={() => expense.type !== 'settlement' && setSelectedExpense(expense)}
                            className={`border rounded-[32px] p-5 flex-row items-center mb-4 shadow-sm active:opacity-90 ${expense.type === 'settlement'
                                ? 'bg-emerald-950/20 border-emerald-900/30'
                                : 'bg-[#0A0A0A] border-zinc-900'
                                }`}
                        >
                            <View className={`w-12 h-12 rounded-2xl border items-center justify-center mr-4 ${expense.type === 'settlement'
                                ? 'bg-emerald-900/30 border-emerald-800/30'
                                : 'bg-zinc-900 border-zinc-800'
                                }`}>
                                {expense.type === 'settlement' ? (
                                    <ArrowRight color="#34D399" size={20} />
                                ) : (
                                    <Receipt color="#71717A" size={20} />
                                )}
                            </View>

                            <View className="flex-1">
                                <View className="flex-row items-center mb-1">
                                    <Text className={`font-black text-sm tracking-tight mr-2 lowercase ${expense.type === 'settlement' ? 'text-emerald-300' : 'text-zinc-100'
                                        }`}>{expense.name}</Text>
                                    {expense.type !== 'settlement' && (
                                        <View className="bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                                            <Text className="text-emerald-500 text-[7px] font-black uppercase tracking-widest">{expense.duration}</Text>
                                        </View>
                                    )}
                                </View>
                                <Text className="text-zinc-600 text-[10px] font-bold">
                                    {expense.type === 'settlement'
                                        ? expense.duration
                                        : <>{expense.paidBy} pagó <Text className="text-zinc-400">{formatCurrency(expense.totalPaid)}</Text></>
                                    }
                                </Text>
                            </View>

                            <View className="items-end">
                                <Text className="text-zinc-500 text-[7px] font-black uppercase tracking-[1.5px] mb-1">
                                    {expense.type === 'settlement' ? 'PAGO' : expense.type === 'owe' ? 'DEBES' : expense.type === 'receive' ? 'TE DEBEN' : 'PAGASTE'}
                                </Text>
                                <Text className={`text-base font-black tracking-tighter ${expense.type === 'settlement' ? 'text-emerald-400' :
                                    expense.type === 'owe' ? 'text-rose-500' :
                                        expense.type === 'receive' ? 'text-emerald-500' : 'text-zinc-700'
                                    }`}>
                                    {expense.type === 'settlement' ? formatCurrency(expense.userAmount) :
                                        expense.type === 'paid' ? '—' : (expense.type === 'owe' ? '-' : '+') + formatCurrency(expense.userAmount)}
                                </Text>
                            </View>
                        </Pressable>
                    ))}
                </View>
            </ScrollView>

            {/* Persistent Bottom "Add Expense" Button */}
            <View style={[s.fabContainer, { bottom: Platform.OS === 'ios' ? 24 : 24 }]}>
                <View style={[s.fabBackground, { height: Platform.OS === 'ios' ? 60 : 64 }]}>
                    <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => setIsAddModalOpen(true)}
                        style={s.fabPressable}
                    >
                        <Text style={[s.fabText, { fontSize: 13, letterSpacing: 2 }]}>AÑADIR GASTO</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <AddExpenseModal
                isOpen={isAddModalOpen}
                onClose={() => {
                    setIsAddModalOpen(false);
                    setExpenseToEdit(null);
                }}
                groupName={groupName as string}
                members={MOCK_MEMBER_DATA}
                expenseToEdit={expenseToEdit}
                onSave={(data) => {
                    if (expenseToEdit) {
                        setExpenses(prev => prev.map(e => e.id === data.id ? data : e));
                    } else {
                        setExpenses(prev => [...prev, data]);
                    }
                }}
            />

            <ExpenseDetailModal
                isOpen={!!selectedExpense}
                onClose={() => setSelectedExpense(null)}
                expense={selectedExpense}
                onEdit={handleEditExpense}
                onDelete={handleDeleteExpense}
            />

            <InviteLinkModal
                isOpen={isInviteModalOpen}
                onClose={() => setIsInviteModalOpen(false)}
                groupId={id as string}
            />
            <EditGroupModal
                isOpen={idEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                isGroupSettled={isGroupSettled}
                initialData={{
                    name: groupName,
                    type: groupType,
                    avatar: groupAvatar
                }}
                onSave={(data) => {
                    setGroupName(data.name);
                    setGroupType(data.type);
                    setGroupAvatar(data.avatar);
                }}
                onDelete={handleDeleteGroup}
            />

            <SettlePaymentModal
                isOpen={settleModal.isOpen}
                onClose={() => setSettleModal(prev => ({ ...prev, isOpen: false }))}
                memberName={settleModal.memberName}
                maxAmount={settleModal.maxAmount}
                direction={settleModal.direction}
                onSettle={handleSettle}
            />
        </View>
    );
}

function InviteLinkModal({ isOpen, onClose, groupId }: { isOpen: boolean, onClose: () => void, groupId: string }) {
    const inviteLink = `https://scope.app/join/${groupId || 'xyz789'}`;

    const handleCopy = () => {
        Alert.alert("Link Copiado", "El enlace de invitación se ha copiado al portapapeles.");
    };

    const handleShare = async () => {
        try {
            await Share.share({
                message: `¡Únete a mi grupo "${groupId}" en Scope! Aquí está el link de invitación: ${inviteLink}`,

                title: 'Invitar al Grupo'
            });
        } catch (error: any) {
            Alert.alert('Error', error.message);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Invitar Miembros" description="Comparte este link para que otros se unan">
            <View className="mt-6 mb-10">
                <View className="bg-zinc-900/50 border border-zinc-800 rounded-[28px] p-6 items-center">
                    <View className="w-16 h-16 bg-zinc-900 rounded-full items-center justify-center mb-6 border border-zinc-800">
                        <Share2 color="#A1A1AA" size={32} />
                    </View>

                    <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-[2.5px] mb-4">Link de Invitación</Text>

                    <View className="bg-black/40 border border-zinc-800 rounded-2xl w-full flex-row items-center px-4 py-4 mb-8">
                        <Text className="text-zinc-400 font-bold flex-1 text-xs" numberOfLines={1}>
                            {inviteLink}
                        </Text>
                        <Pressable
                            onPress={handleCopy}
                            style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
                            className="bg-zinc-800 p-2 rounded-xl"
                        >
                            <Copy color="#FFFFFF" size={16} />
                        </Pressable>
                    </View>

                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleShare}
                        className="bg-white w-full py-5 rounded-[24px] items-center justify-center shadow-lg shadow-white/10"
                    >
                        <Text className="text-black font-black uppercase tracking-widest text-xs">Compartir Link</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const s = StyleSheet.create({
    fabContainer: {
        position: 'absolute',
        left: 0,
        right: 0,
        paddingHorizontal: 20,
        zIndex: 999,
        elevation: 999,
        alignItems: 'stretch',
    },
    backButton: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 20,
        marginRight: 12,
    },
    deleteButton: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(244, 63, 94, 0.1)',
        borderRadius: 20,
    },
    deleteActionContainer: {
        backgroundColor: '#F43F5E',
        justifyContent: 'center',
        alignItems: 'center',
        width: 80,
        borderRadius: 28,
        marginLeft: 12,
        shadowColor: '#F43F5E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    reminderActionOuter: {
        justifyContent: 'center',
        alignItems: 'center',
        width: 140,
        marginRight: 4,
    },
    blob: {
        position: 'absolute',
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
    },
    blobShadow: {
        shadowColor: '#F59E0B',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.5,
        shadowRadius: 15,
        elevation: 12,
    },
    reminderTextBadge: {
        position: 'absolute',
        bottom: -28,
        color: '#F59E0B',
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 3,
        textAlign: 'center',
        width: 140,
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    fabBackground: {
        backgroundColor: '#FFFFFF',
        borderRadius: 999, // Perfect pill
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
        overflow: 'hidden', // Contain press ripple/opacity
    },
    fabPressable: {
        flex: 1, // Crucial: forces touch area to fill the whole white background
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
    },
    fabText: {
        color: 'black',
        fontWeight: '900',
        textTransform: 'uppercase',
    }
});
