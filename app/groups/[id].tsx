import * as React from 'react';
import { View, Text, ScrollView, Pressable, TouchableOpacity, Image, Platform, StyleSheet, Alert, Share, AlertButton } from 'react-native';
import { ForceTouchGestureHandler, State, ForceTouchGestureHandlerGestureEvent } from 'react-native-gesture-handler';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { doc, getDoc, collection, query, where, onSnapshot, writeBatch, increment, deleteDoc } from 'firebase/firestore';
import { ref, deleteObject, listAll } from 'firebase/storage';
import * as Haptics from 'expo-haptics';
import { db, storage } from '../../services/firebase/firebase';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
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
    ChevronRight,
    ChevronDown,
    Sparkles,
    Layers,
} from 'lucide-react-native';
import { LiquidGlass } from '../../components/ui/LiquidGlass';
import { Modal } from '../../components/ui/Modal';
import { AddExpenseModal } from '../../components/hub/AddExpenseModal';
import { EditGroupModal } from '../../components/hub/EditGroupModal';
import { ExpenseDetailModal } from '../../components/hub/ExpenseDetailModal';
import { SettlePaymentModal } from '../../components/hub/SettlePaymentModal';
import { SettleSelectionModal } from '../../components/hub/SettleSelectionModal';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { Group, GroupExpense, GroupMember } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { NotificationService } from '../../services/notifications/NotificationService';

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

// Removed mock data as it's now handled by the store

export default function GroupDetailScreen() {
    const { id, name: paramName, type: paramType, avatar: paramAvatar } = useLocalSearchParams();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { colors, isDark } = useTheme();
    const { isGhostMode } = useAppStore();
    const user = useAppStore(state => state.user);
    const myUid = user?.uid || '';
    const groups = useAppStore(state => state.groups);
    const updateGroup = useAppStore(state => state.updateGroup);
    const deleteGroup = useAppStore(state => state.deleteGroup);
    const deleteExpense = useAppStore(state => state.deleteExpense);

    console.log("📱 Hook: updateGroup available?", typeof updateGroup === 'function');

    // Get the current group from the store
    const group = React.useMemo(() => {
        return groups.find(g => g.id === id);
    }, [id, groups]);

    const [fetchedMembers, setFetchedMembers] = React.useState<GroupMember[]>([]);

    React.useEffect(() => {
        const fetchMembers = async () => {
            if (!group?.members || group.members.length === 0) {
                setFetchedMembers([]);
                return;
            }
            try {
                const memberPromises = group.members.map(async (uid) => {
                    const userDoc = await getDoc(doc(db, 'users', uid));
                    const existingDetail = group.membersDetail?.find(m => m.id === uid);

                    if (userDoc.exists()) {
                        const data = userDoc.data();
                        const displayName = data.displayName || data.name || existingDetail?.name || 'Usuario';
                        return {
                            id: uid,
                            name: displayName,
                            email: data.email || existingDetail?.email || '',
                            initials: displayName.charAt(0).toUpperCase(),
                            role: existingDetail?.role || 'member',
                            status: existingDetail?.status || 'A mano'
                        } as GroupMember;
                    } else if (existingDetail) {
                        return existingDetail;
                    }
                    return null;
                });

                const results = await Promise.all(memberPromises);
                setFetchedMembers(results.filter(Boolean) as GroupMember[]);
            } catch (error) {
                console.error("Error fetching member profiles:", error);
            }
        };
        fetchMembers();
    }, [group?.members, group?.membersDetail]);

    const members = React.useMemo(() => {
        return [...fetchedMembers].sort((a, b) => {
            if (a.id === myUid) return -1;
            if (b.id === myUid) return 1;
            return 0;
        });
    }, [fetchedMembers, myUid]);


    const [fetchedExpenses, setFetchedExpenses] = React.useState<any[]>(group?.expenses || []);

    React.useEffect(() => {
        if (!id) return;
        const q = query(collection(db, 'shared_transactions'), where('groupId', '==', id));
        const unsub = onSnapshot(q, (snapshot) => {
            const myUid = useAppStore.getState().user?.uid || '';
            const txs = snapshot.docs.map(docSnap => {
                const data = docSnap.data();
                const transformed: any = {
                    ...data,
                    id: docSnap.id,
                    createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt || Date.now())
                };

                // --- LEGACY MINIMAL MAPPING ---
                if (!transformed.name && transformed.description) transformed.name = transformed.description;
                if (!transformed.name && data.title) transformed.name = data.title;
                if (!transformed.totalPaid && transformed.amount) transformed.totalPaid = transformed.amount;
                if (!transformed.duration && (transformed.date || transformed.createdAt)) {
                    try {
                        const dateToUse = transformed.date || transformed.createdAt;
                        const dateObj = typeof dateToUse?.toDate === 'function' ? dateToUse.toDate() : new Date(dateToUse);
                        transformed.duration = dateObj.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
                    } catch (e) {
                        transformed.duration = '';
                    }
                }

                // Type and UserAmount calculation based STRICTLY on uid splits
                if (transformed.type === 'expense' || !transformed.type || transformed.type === 'owe' || transformed.type === 'receive' || transformed.type === 'settlement' || data.type === 'settlement') {

                    if (transformed.type === 'settlement' || data.status === 'settled') {
                        transformed.type = 'settlement';
                        transformed.userAmount = transformed.totalPaid || transformed.amount || data.amountOwed || 0;
                    } else {
                        // In case of older data fallback to string matching, but prioritize exact UID
                        const isPayer = transformed.paidById === myUid || transformed.paidBy === 'Tú' || transformed.paidBy === 'Yo';
                        const userShare = transformed.splits?.[myUid] || transformed.splits?.['Tú'] || transformed.splits?.['Yo'] || 0;

                        if (isPayer) {
                            transformed.type = 'receive';
                            transformed.userAmount = Math.max(0, (transformed.totalPaid || 0) - userShare);
                        } else {
                            transformed.type = 'owe';
                            transformed.userAmount = userShare;
                        }
                    }
                }

                return transformed;
            });

            // Sort by date (newest first)
            txs.sort((a, b) => {
                const dateA = a.createdAt instanceof Date ? a.createdAt.getTime() : new Date(a.createdAt).getTime();
                const dateB = b.createdAt instanceof Date ? b.createdAt.getTime() : new Date(b.createdAt).getTime();
                return dateB - dateA;
            });

            setFetchedExpenses(txs);
        });

        return () => unsub();
    }, [id]);

    const expenses = fetchedExpenses;
    const groupName = group?.name || (paramName as string) || 'Sin nombre';
    const groupType = group?.type || (paramType as string) || 'Otro';
    const groupAvatar = group?.avatar || (paramAvatar as string) || '#6366f1';
    const isCreator = !!group && group.createdBy === myUid;
    // showSimplified reads from Firestore so all members see the same view
    const showSimplified = group?.simplifyDebts ?? false;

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

    const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
    const [isInviteModalOpen, setIsInviteModalOpen] = React.useState(false);
    const [isBalanceExpanded, setIsBalanceExpanded] = React.useState(false);
    const [expandedMemberId, setExpandedMemberId] = React.useState<string | null>(null);
    const [selectedExpense, setSelectedExpense] = React.useState<any | null>(null);
    const [expenseToEdit, setExpenseToEdit] = React.useState<any | null>(null);
    const [idEditModalOpen, setIsEditModalOpen] = React.useState(false);
    const [settleModal, setSettleModal] = React.useState<{
        isOpen: boolean;
        memberName: string;
        memberId: string;
        maxAmount: number;
        direction: 'owe' | 'receive';
    }>({ isOpen: false, memberName: '', memberId: '', maxAmount: 0, direction: 'owe' });
    const [isSettleSelectionOpen, setIsSettleSelectionOpen] = React.useState(false);
    const [reminderCounts, setReminderCounts] = React.useState<Record<string, number>>({});
    const isProcessingAction = React.useRef(false);
    const [isHistoryExpanded, setIsHistoryExpanded] = React.useState(false);
    const [expandedMSIIds, setExpandedMSIIds] = React.useState<string[]>([]);

    const groupedExpenses = React.useMemo(() => {
        const result: any[] = [];
        const msiMap: Record<string, any[]> = {};

        // Sort all expenses by date (most recent first)
        const sorted = [...fetchedExpenses].sort((a, b) => {
            const dateA = new Date(a.date).getTime();
            const dateB = new Date(b.date).getTime();
            return dateB - dateA;
        });

        sorted.forEach(exp => {
            if (exp.parentExpenseId) {
                if (!msiMap[exp.parentExpenseId]) msiMap[exp.parentExpenseId] = [];
                msiMap[exp.parentExpenseId].push(exp);
            } else {
                result.push(exp);
            }
        });

        // Add MSI parent summaries
        Object.keys(msiMap).forEach(parentId => {
            const installments = msiMap[parentId].sort((a, b) => (a.installmentIndex || 0) - (b.installmentIndex || 0));
            const first = installments[0];
            const totalAmount = installments.reduce((sum, inst) => sum + (inst.totalPaid || 0), 0);

            // Re-insert into result at the position of the most recent installment?
            // Actually, let's just make a "Group" object
            result.push({
                id: parentId,
                name: first.name.replace(/\s\(\d+\/\d+\)$/, ''), // Remove (1/12) etc
                type: 'msi_group',
                totalPaid: Math.round(totalAmount * 100) / 100,
                duration: `${installments.length} MESES`,
                date: first.date,
                isMSI: true,
                paidById: first.paidById,
                installments: installments,
                parentExpenseId: null // It is the parent
            });
        });

        return result.sort((a, b) => {
            const dateA = new Date(a.date).getTime();
            const dateB = new Date(b.date).getTime();
            return dateB - dateA;
        });
    }, [fetchedExpenses]);

    const calculatedBalances = React.useMemo(() => {
        const balances: Record<string, number> = {};
        // Initialize with 0 for all current members
        members.forEach(m => balances[m.id] = 0);

        fetchedExpenses.forEach(exp => {
            // Anyone in splits owes money (decrements)
            Object.entries(exp.splits || {}).forEach(([uid, amount]) => {
                const amt = Number(amount) || 0;
                if (balances[uid] === undefined) balances[uid] = 0;
                balances[uid] -= amt;
            });
            // Payer gets back the totalPaid (increments)
            if (exp.paidById) {
                if (balances[exp.paidById] === undefined) balances[exp.paidById] = 0;
                balances[exp.paidById] += Number(exp.totalPaid) || 0;
            }
        });

        // Round to 2 decimals to avoid floating point errors
        Object.keys(balances).forEach(uid => {
            balances[uid] = Math.round(balances[uid] * 100) / 100;
        });

        return balances;
    }, [fetchedExpenses, members]);

    const handleSettle = async (amount: number) => {
        const { direction, memberName, memberId } = settleModal;
        if (!group || !myUid) return;

        const debtorId = direction === 'owe' ? myUid : memberId;
        const creditorId = direction === 'owe' ? memberId : myUid;
        const fromName = direction === 'owe' ? 'Tú' : memberName;

        const settlementId = `s${Date.now()}`;
        const settlementEntry: any = {
            id: settlementId,
            name: "Settlement / Pago",
            description: "Settlement / Pago",
            amount: amount,
            duration: new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }),
            paidBy: fromName,
            paidById: debtorId,
            totalPaid: amount,
            type: 'settlement',
            status: 'settled',
            userAmount: amount, // For legacy UI 
            groupId: id as string,
            date: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            splits: { [creditorId]: amount },
            members: [debtorId, creditorId]
        };

        try {
            const batch = writeBatch(db);
            const expenseRef = doc(db, 'shared_transactions', settlementId);
            const groupRef = doc(db, 'groups', group.id);

            batch.set(expenseRef, settlementEntry, { merge: true });

            // No longer need to update balances in Firestore, 
            // as they are calculated live from the history.

            await batch.commit();

            // Send push notification for settlement
            NotificationService.notifyGroupMembers(
                group.id,
                myUid,
                "¡Cuentas saldadas! 🤝",
                `${fromName} te pagó ${formatCurrency(amount)}`
            ).catch(err => console.error("Notification error:", err));

            setSettleModal(prev => ({ ...prev, isOpen: false }));
        } catch (error) {
            console.error("Error settling:", error);
            Alert.alert("Error", "No se pudo procesar el pago");
        }
    };


    const handleAddMember = (newMember: { name: string; email: string }) => {
        const member: GroupMember = {
            id: Date.now().toString(),
            name: newMember.name,
            email: newMember.email,
            initials: newMember.name.charAt(0).toUpperCase(),
            role: 'member',
            status: 'A mano'
        };
        const updatedMembers = [...members, member];

        if (group) {
            updateGroup({
                ...group,
                membersDetail: updatedMembers,
                members: [...(group.members || []), member.id]
            });
        }
    };

    const handleDeleteMember = (member: GroupMember) => {
        // Validación: Solo se puede eliminar si sus cuentas están saldadas
        const balance = calculatedBalances[member.id] || 0;
        const isSettled = Math.abs(balance) < 0.01;

        if (!isSettled) {
            const theyOwe = balance < -0.01;
            Alert.alert(
                "¡No tan rápido! ✋",
                `${member.name} todavía ${theyOwe ? 'debe dinero al grupo' : 'tiene saldo a favor'}. Primero salda las cuentas para poder eliminarlo.`,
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
                    onPress: () => {
                        const updatedMembers = members.filter(m => m.id !== member.id);
                        if (group) {
                            updateGroup({
                                ...group,
                                membersDetail: updatedMembers,
                                members: group.members?.filter(id => id !== member.id) || []
                            });
                        }
                    }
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
                    onPress: async () => {
                        if (!group) return;
                        try {
                            const batch = writeBatch(db);
                            const expensesToDelete = expense.type === 'msi_group' ? expense.installments : [expense];

                            // Limpieza de Storage para cada gasto a eliminar
                            for (const exp of expensesToDelete) {
                                if (exp.verifications) {
                                    for (const uid of Object.keys(exp.verifications)) {
                                        try {
                                            const storageRef = ref(storage, `groups/${group.id}/proofs/${exp.id}_${uid}`);
                                            await deleteObject(storageRef);
                                        } catch (storageErr) {
                                            // Silently fail if file not found
                                            console.log("Storage cleanup skip:", storageErr);
                                        }
                                    }
                                }
                                const expenseRef = doc(db, 'shared_transactions', exp.id);
                                batch.delete(expenseRef);
                            }

                            // Cascading delete: Remove associated commitments from personal planners for all members
                            const parentId = expense.type === 'msi_group' ? expense.id : (expense.parentExpenseId || expense.id);
                            if (group && group.members) {
                                group.members.forEach(uid => {
                                    const commitRef = doc(db, 'commitments', `${uid}_${parentId}`);
                                    batch.delete(commitRef);
                                });
                            }

                            await batch.commit();
                        } catch (error) {
                            console.error("Error deleting expense:", error);
                            Alert.alert("Error", "No se pudo eliminar el gasto");
                        }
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
                    onPress: async () => {
                        if (id) {
                            try {
                                // 1. Limpiar todo el Storage del grupo (pruebas de pago)
                                const proofsRef = ref(storage, `groups/${id}/proofs`);
                                const proofsList = await listAll(proofsRef);

                                const deletePromises = proofsList.items.map(item => deleteObject(item));
                                await Promise.all(deletePromises);

                                // 2. Eliminar el grupo de Firestore
                                await deleteGroup(id as string);
                                console.log('Grupo y archivos eliminados');
                                router.back();
                            } catch (error) {
                                console.error("Error deleting group storage/metadata:", error);
                                // Aún así intentamos borrar el grupo si falla el storage
                                await deleteGroup(id as string);
                                router.back();
                            }
                        }
                    }
                }
            ]
        );
    };

    const handleMemberAction = async (member: GroupMember) => {
        if (isProcessingAction.current) return;

        const isMe = member.id === myUid;
        if (isMe) return;

        isProcessingAction.current = true;

        // Feedback háptico fuerte
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

        // Si las cuentas están simplificadas, recordamos si tiene deudas globales (balance negativo).
        // Si no están simplificadas, recordamos solo si me debe directamente a mí (saldo neto directo).
        const memberBalance = calculatedBalances[member.id] || 0;
        const owesMe = showSimplified
            ? memberBalance < -0.01
            : (rawDebtsPerMember[member.id]?.[myUid] || 0) > 0.01;

        const options: AlertButton[] = [
            {
                text: "Eliminar del grupo",
                style: 'destructive',
                onPress: () => {
                    isProcessingAction.current = false;
                    handleDeleteMember(member);
                }
            },
            {
                text: "Cancelar",
                style: 'cancel',
                onPress: () => {
                    isProcessingAction.current = false;
                }
            }
        ];

        if (owesMe) {
            options.unshift({
                text: "Enviar recordatorio de pago",
                style: 'default',
                onPress: () => {
                    isProcessingAction.current = false;
                    const count = (reminderCounts[member.id] || 0) + 1;
                    setReminderCounts(prev => ({ ...prev, [member.id]: count }));

                    if (count === 1) {
                        Alert.alert("Recordatorio Enviado 🔔", `Listo, se le avisó a ${member.name} que hay cuentas pendientes.`);
                    } else if (count === 2) {
                        Alert.alert("Segundo Recordatorio 🔔🔔", `Se le volvió a avisar a ${member.name}. Ya siente la presión social.`);
                    } else {
                        Alert.alert("Aviso Ignorado 😤", `Ya se le avisó varias veces a ${member.name}. A lo mejor ocupa una llamada...`);
                    }

                    // Send push notification reminder
                    NotificationService.sendPushNotification(
                        member.id, // NotificationService handles fetching token if UID is passed
                        "Recordatorio de pago 🔔",
                        `${user?.displayName || 'Un amigo'} te envió un recordatorio de gastos pendientes en el grupo.`
                    ).catch(err => console.error("Notification error:", err));
                }
            });
        }

        Alert.alert(
            member.name,
            `¿Qué quieres hacer con ${member.name}?`,
            options,
            { onDismiss: () => { isProcessingAction.current = false; } }
        );
    };

    const getDynamicName = React.useCallback((uid?: string) => {
        if (!uid) return 'Otro';
        if (uid === myUid) return 'Tú';
        const member = members.find(m => m.id === uid);
        return member?.name || 'Otro';
    }, [members]);

    // Pair-wise balances: cuánto se debe cada par tras cancelar deudas cruzadas.
    // Caso de prueba: A paga $300 (100 c/u), B paga $150 (50 c/u)
    // Resultado: B→A: $50, C→A: $100, C→B: $50
    const rawDebtsPerMember = React.useMemo(() => {
        // Paso 1: Acumular deudas brutas rawMap[debtor][creditor]
        const rawMap: Record<string, Record<string, number>> = {};

        expenses.forEach(exp => {
            if (!exp.splits || !exp.paidById) return;
            const payerId = exp.paidById;
            Object.entries(exp.splits as Record<string, number>).forEach(([uid, share]) => {
                const shareAmt = Number(share) || 0;
                if (uid !== payerId && shareAmt > 0.005) {
                    if (!rawMap[uid]) rawMap[uid] = {};
                    rawMap[uid][payerId] = Math.round(((rawMap[uid][payerId] || 0) + shareAmt) * 100) / 100;
                }
            });
        });

        // Paso 2: Cancelar deudas cruzadas entre cada par → solo queda el saldo neto
        const netMap: Record<string, Record<string, number>> = {};
        const seenPairs = new Set<string>();

        Object.keys(rawMap).forEach(a => {
            Object.keys(rawMap[a]).forEach(b => {
                const pairKey = [a, b].sort().join('|');
                if (seenPairs.has(pairKey)) return;
                seenPairs.add(pairKey);

                const aOwesB = rawMap[a]?.[b] || 0;
                const bOwesA = rawMap[b]?.[a] || 0;
                const net = Math.round((aOwesB - bOwesA) * 100) / 100;

                if (net > 0.005) {
                    // a le debe la diferencia a b
                    if (!netMap[a]) netMap[a] = {};
                    netMap[a][b] = net;
                } else if (net < -0.005) {
                    // b le debe la diferencia a a
                    if (!netMap[b]) netMap[b] = {};
                    netMap[b][a] = Math.abs(net);
                }
                // Si net ≈ 0 → están a mano, no se registra nada
            });
        });

        return netMap;
    }, [expenses]);

    const simplifiedDebts = React.useMemo(() => {
        const balances = { ...calculatedBalances };
        const debtors: { id: string, amount: number }[] = [];
        const creditors: { id: string, amount: number }[] = [];

        Object.keys(balances).forEach(uid => {
            const b = balances[uid] || 0;
            // Round to 2 decimals
            const rounded = Math.round(b * 100) / 100;
            if (rounded < -0.01) debtors.push({ id: uid, amount: Math.abs(rounded) });
            else if (rounded > 0.01) creditors.push({ id: uid, amount: rounded });
        });

        debtors.sort((a, b) => b.amount - a.amount);
        creditors.sort((a, b) => b.amount - a.amount);

        const debts: { from: string, to: string, amount: number }[] = [];
        let i = 0, j = 0;

        while (i < debtors.length && j < creditors.length) {
            const debtor = debtors[i];
            const creditor = creditors[j];
            const amount = Math.min(debtor.amount, creditor.amount);

            if (amount > 0.01) {
                debts.push({ from: debtor.id, to: creditor.id, amount });
            }

            debtor.amount -= amount;
            creditor.amount -= amount;

            if (debtor.amount < 0.01) i++;
            if (creditor.amount < 0.01) j++;
        }

        return debts;
    }, [calculatedBalances]);

    // Deudas para mostrar según la configuración del grupo (Simplificadas o Brutas por pareja)
    const displayDebts = React.useMemo(() => {
        if (showSimplified) return simplifiedDebts;

        // Flatten rawDebtsPerMember to Debt[] type
        const debts: { from: string, to: string, amount: number }[] = [];
        Object.entries(rawDebtsPerMember).forEach(([debtorId, credMap]) => {
            Object.entries(credMap).forEach(([creditorId, amount]) => {
                if (amount > 0.01) {
                    debts.push({ from: debtorId, to: creditorId, amount });
                }
            });
        });
        return debts;
    }, [showSimplified, simplifiedDebts, rawDebtsPerMember]);

    // Derived: My relevant debts for quick actions (used in "Acciones Rápidas")
    const myDebts = React.useMemo(() => {
        if (!myUid) return [];
        return displayDebts.filter(d => d.from === myUid || d.to === myUid);
    }, [displayDebts, myUid]);

    const handleQuickSettleSelect = React.useCallback(async () => {
        if (myDebts.length > 0) {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setIsSettleSelectionOpen(true);
        }
    }, [myDebts]);

    // Un grupo está saldado si no hay deudas simplificadas ni deudas directas pendientes
    const allSettled = React.useMemo(() => {
        return simplifiedDebts.length === 0 && Object.keys(rawDebtsPerMember).length === 0;
    }, [simplifiedDebts, rawDebtsPerMember]);

    const isGroupSettled = React.useMemo(() => {
        return simplifiedDebts.length === 0;
    }, [simplifiedDebts]);


    // En un escenario real, buscaríamos el grupo por ID en una base de datos.
    // For now, read from search params (passed during navigation) with fallback to mock data.
    // Editable state — overrides defaults when user edits


    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            {/* Immersive Background Image or Color */}
            <View style={[StyleSheet.absoluteFill, (groupAvatar?.startsWith('#') ?? true) && { backgroundColor: groupAvatar || '#6366f1' }]}>
                {groupAvatar && !groupAvatar.startsWith('#') && (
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
                className="absolute top-0 left-0 right-0 z-50 px-4"
                style={{ paddingTop: Platform.OS === 'android' ? 32 : insets.top }}
                pointerEvents="box-none"
            >
                <LiquidGlass
                    intensity={90}
                    tint={isDarkTheme ? 'dark' : 'light'}
                    className="flex-row items-center justify-between px-6 h-[64px] rounded-[32px] bg-white/10"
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
                            <Plane color={textColor} size={18} />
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

                {/* Acciones Rápidas - "Saldar Cuentas" Prominencia */}
                {myDebts.length > 0 && (
                    <View className="mb-10">

                        <TouchableOpacity activeOpacity={0.8} onPress={handleQuickSettleSelect} className="w-full">
                            <View
                                style={{
                                    backgroundColor: isDark ? '#FFFFFF' : '#000000'
                                }}
                                className="rounded-[32px] py-6 items-center justify-center"
                            >
                                <Text
                                    style={{ color: isDark ? '#000000' : '#FFFFFF' }}
                                    className="font-black text-[13px] uppercase tracking-[3px]"
                                >
                                    Saldar Cuentas
                                </Text>
                            </View>
                        </TouchableOpacity>
                    </View>
                )}


                {/* Saldos Netos — por miembro con desglose expandible */}
                <View className="mb-12">
                    <View className="flex-row items-center justify-between mb-6 px-1">
                        <View style={{ backgroundColor: isDark ? '#000000' : '#FFFFFF' }} className="px-3 py-1.5 rounded-full shadow-sm">
                            <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-[10px] font-black uppercase tracking-[2.5px]">Miembros y Saldos</Text>
                        </View>
                        <View className="flex-row items-center gap-2">
                            <Pressable
                                onPress={() => setIsInviteModalOpen(true)}
                                style={{ backgroundColor: isDark ? '#18181B' : '#F4F4F5', borderColor: isDark ? '#27272A' : '#E4E4E7' }}
                                className="flex-row items-center px-4 py-1.5 rounded-full border active:opacity-70"
                            >
                                <Plus color={isDark ? "#A1A1AA" : "#71717A"} size={11} style={{ marginRight: 4 }} />
                                <Text style={{ color: isDark ? '#A1A1AA' : '#71717A' }} className="text-[8px] font-black uppercase tracking-widest">Invitar</Text>
                            </Pressable>
                        </View>
                    </View>

                    {allSettled && (
                        <View className="mb-6">
                            <LiquidGlass intensity={20} tint={isDark ? 'dark' : 'light'} className="p-6 rounded-[28px] border border-zinc-900/50 bg-zinc-900/10 items-center justify-center">
                                <Text style={{ color: isDark ? '#F4F4F5' : '#18181B' }} className="text-[10px] font-bold text-center leading-5 uppercase tracking-[2px] opacity-70">
                                    ¡Todos a mano! No hay deudas pendientes.
                                </Text>
                            </LiquidGlass>
                        </View>
                    )}

                    <View style={{ gap: 20 }}>
                        {/* ─── GUÍA DE TRANSFERENCIAS (SOLO SI SHOWSIMPLIFIED) ───────────────────────────── */}
                        {showSimplified && simplifiedDebts.length > 0 && (
                            <View>
                                <View style={{ backgroundColor: isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.05)', borderColor: 'rgba(99,102,241,0.2)' }} className="p-4 mb-3 rounded-[24px] border">
                                    <View className="flex-row items-center gap-2 mb-1.5">
                                        <Sparkles color="#818CF8" size={12} />
                                        <Text className="text-indigo-400 text-[10px] font-black uppercase tracking-widest">Deudas Simplificadas</Text>
                                    </View>
                                    <Text style={{ color: isDark ? '#A1A1AA' : '#71717A' }} className="text-[10px] leading-relaxed font-medium">
                                        Calculamos los saldos netos para que realicen las mínimas transferencias posibles entre ustedes.
                                    </Text>
                                </View>
                                <View style={{ gap: 8 }}>
                                    {simplifiedDebts.map((debt, idx) => {
                                        const iOwe = debt.from === myUid;
                                        const theyOwe = debt.to === myUid;
                                        const otherUid = iOwe ? debt.to : debt.from;
                                        const m = members.find(mem => mem.id === otherUid);
                                        const fromMember = members.find(mem => mem.id === debt.from);
                                        const toMember = members.find(mem => mem.id === debt.to);
                                        if (!fromMember && !toMember) return null;

                                        const canSettle = iOwe || theyOwe;
                                        const label = iOwe
                                            ? `Le debes a ${toMember?.name || 'otro'}`
                                            : theyOwe
                                                ? `${fromMember?.name || 'otro'} te debe`
                                                : `${fromMember?.name || '?'} → ${toMember?.name || '?'}`;

                                        const borderColor = iOwe ? 'border-rose-500/40' : theyOwe ? 'border-emerald-500/40' : 'border-zinc-500/30';
                                        const bgColor = iOwe ? 'bg-rose-500/10' : theyOwe ? 'bg-emerald-500/10' : 'bg-zinc-500/5';
                                        const amountColor = iOwe ? '#F87171' : '#34D399';

                                        return (
                                            <TouchableOpacity
                                                key={idx}
                                                activeOpacity={canSettle ? 0.85 : 1}
                                                onPress={() => {
                                                    if (!canSettle || !m) return;
                                                    setSettleModal({
                                                        isOpen: true,
                                                        memberName: m.name,
                                                        memberId: m.id,
                                                        maxAmount: debt.amount,
                                                        direction: iOwe ? 'owe' : 'receive'
                                                    });
                                                }}
                                            >
                                                <LiquidGlass intensity={20} tint={isDark ? 'dark' : 'light'} className={`p-4 rounded-[20px] border ${borderColor} ${bgColor}`}>
                                                    <View className="flex-row justify-between items-center">
                                                        <View style={{ flex: 1 }}>
                                                            <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-[9px] font-black uppercase tracking-widest mb-0.5">{label}</Text>
                                                            {canSettle && (
                                                                <Text style={{ color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.3)' }} className="text-[8px] font-bold">
                                                                    Toca para saldar rápido
                                                                </Text>
                                                            )}
                                                        </View>
                                                        <View className="items-end">
                                                            <Text style={{ color: amountColor }} className="text-base font-black tracking-tight">{formatCurrency(debt.amount)}</Text>
                                                        </View>
                                                    </View>
                                                </LiquidGlass>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </View>
                        )}

                        {/* ─── LISTA INTEGRAL DE MIEMBROS ──────────────────────── */}
                        <View style={{ gap: 10 }}>
                            {members.map(member => {
                                const balances = calculatedBalances;
                                const memberNetBalance = balances[member.id] || 0;
                                const isMe = member.id === myUid;
                                const isExpanded = expandedMemberId === member.id;

                                // Cuánto debe este miembro a otros (usando displayDebts para consistencia con el modo)
                                const owesArr = displayDebts.filter(d => d.from === member.id);
                                const owes: Record<string, number> = {};
                                owesArr.forEach(d => owes[d.to] = d.amount);

                                // Cuánto le deben otros a este miembro (usando displayDebts)
                                const owedByArr = displayDebts.filter(d => d.to === member.id);
                                const owedBy: Record<string, number> = {};
                                owedByArr.forEach(d => owedBy[d.from] = d.amount);

                                const totalOwes = Object.values(owes).reduce((a, b) => a + b, 0);
                                const totalOwedBy = Object.values(owedBy).reduce((a, b) => a + b, 0);
                                const hasActivity = totalOwes > 0.01 || totalOwedBy > 0.01;

                                const balanceColor = memberNetBalance > 0.01 ? '#34D399' : memberNetBalance < -0.01 ? '#F87171' : (isDark ? '#71717A' : '#A1A1AA');

                                return (
                                    <ForceTouchGestureHandler
                                        key={member.id}
                                        onGestureEvent={(event: ForceTouchGestureHandlerGestureEvent) => {
                                            if (event.nativeEvent.force > 0.6 && event.nativeEvent.state === State.ACTIVE) {
                                                // Evitar múltiples disparos (pero ForceTouch no tiene "onActivate" nativo fácil, se suele usar state)
                                                handleMemberAction(member);
                                            }
                                        }}
                                        minForce={0}
                                    >
                                        <TouchableOpacity
                                            activeOpacity={hasActivity ? 0.85 : 1}
                                            delayPressIn={120}
                                            delayLongPress={280} // Más rápido para simular presión fuerte (Haptic Touch)
                                            onLongPress={() => handleMemberAction(member)}
                                            onPress={() => {
                                                if (!hasActivity) return;
                                                setExpandedMemberId(isExpanded ? null : member.id);
                                            }}
                                            style={{ marginBottom: 10 }}
                                        >

                                            <LiquidGlass
                                                intensity={20}
                                                tint={isDark ? 'dark' : 'light'}
                                                className={`rounded-[26px] border ${isExpanded ? 'border-white/20' : 'border-white/8'}`}
                                                style={{ borderColor: isExpanded ? (isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)') : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)') }}
                                            >
                                                {/* Member Header Row */}
                                                <View className="p-4 flex-row items-center">
                                                    {/* Avatar */}
                                                    <View style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }} className="w-11 h-11 rounded-full items-center justify-center mr-3">
                                                        <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-base font-black">
                                                            {member.initials || member.name.charAt(0).toUpperCase()}
                                                        </Text>
                                                    </View>
                                                    {/* Name + subtitle */}
                                                    <View style={{ flex: 1 }}>
                                                        <View className="flex-row items-center gap-2">
                                                            <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-sm font-black tracking-tight">
                                                                {isMe ? 'Tú' : member.name}
                                                            </Text>
                                                            {member.id === group?.createdBy && (
                                                                <View style={{ backgroundColor: isDark ? 'rgba(99,102,241,0.2)' : 'rgba(99,102,241,0.1)', borderColor: 'rgba(99,102,241,0.3)' }} className="px-2 py-0.5 rounded-full border ml-1">
                                                                    <Text className="text-indigo-400 text-[7px] font-black uppercase tracking-widest">Admin</Text>
                                                                </View>
                                                            )}
                                                        </View>
                                                        <Text style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.3)' }} className="text-[9px] font-black uppercase tracking-[1px] mt-0.5" numberOfLines={1}>
                                                            {member.email || (!hasActivity ? 'A mano' : (isExpanded ? 'Toca para colapsar' : 'Toca para ver desglose'))}
                                                        </Text>
                                                        {member.email && (
                                                            <Text style={{ color: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.2)' }} className="text-[8px] font-bold mt-0.5">
                                                                {!hasActivity ? 'A mano' : (isExpanded ? 'Colapsar' : 'Ver desglose')}
                                                            </Text>
                                                        )}
                                                    </View>
                                                    {/* Net balance */}
                                                    <View className="items-end">
                                                        <Text style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.25)' }} className="text-[7px] font-black uppercase tracking-widest mb-0.5">Balance neto</Text>
                                                        <Text style={{ color: balanceColor }} className="text-base font-black tracking-tight">
                                                            {memberNetBalance >= 0 ? '+' : ''}{formatCurrency(memberNetBalance)}
                                                        </Text>
                                                        {hasActivity && (
                                                            <ChevronDown
                                                                size={12}
                                                                color={isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.25)'}
                                                                style={{ transform: [{ rotate: isExpanded ? '180deg' : '0deg' }], marginTop: 4 }}
                                                            />
                                                        )}
                                                    </View>
                                                </View>

                                                {/* Expanded Detail */}
                                                {isExpanded && (
                                                    <View style={{ borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', borderTopWidth: 1 }} className="px-4 pb-4 pt-3">

                                                        {/* Debe a... */}
                                                        {Object.entries(owes).length > 0 && (
                                                            <View className="mb-3">
                                                                <Text style={{ color: '#F87171' }} className="text-[8px] font-black uppercase tracking-[2px] mb-2">
                                                                    {isMe ? 'Debes a' : `${member.name} debe a`}
                                                                </Text>
                                                                {Object.entries(owes).map(([creditorId, amount]) => {
                                                                    const creditor = members.find(m => m.id === creditorId);
                                                                    if (!creditor) return null;
                                                                    const canSettle = isMe;
                                                                    return (
                                                                        <TouchableOpacity
                                                                            key={creditorId}
                                                                            activeOpacity={canSettle ? 0.8 : 1}
                                                                            onPress={() => {
                                                                                if (!canSettle) return;
                                                                                setSettleModal({ isOpen: true, memberName: creditor.name, memberId: creditor.id, maxAmount: amount, direction: 'owe' });
                                                                            }}
                                                                            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, marginBottom: 4, backgroundColor: isDark ? 'rgba(248,113,113,0.08)' : 'rgba(248,113,113,0.06)', borderWidth: 1, borderColor: 'rgba(248,113,113,0.15)' }}
                                                                        >
                                                                            <Text style={{ color: isDark ? '#FECACA' : '#DC2626' }} className="text-[10px] font-bold">
                                                                                {creditor.id === myUid ? 'a Ti' : `a ${creditor.name}`}
                                                                            </Text>
                                                                            <View className="flex-row items-center gap-2">
                                                                                <Text style={{ color: '#F87171' }} className="text-sm font-black">{formatCurrency(amount)}</Text>
                                                                                {canSettle && <Text style={{ color: 'rgba(248,113,113,0.6)' }} className="text-[7px] font-black uppercase">Saldar</Text>}
                                                                            </View>
                                                                        </TouchableOpacity>
                                                                    );
                                                                })}
                                                            </View>
                                                        )}

                                                        {/* Le deben... */}
                                                        {Object.entries(owedBy).length > 0 && (
                                                            <View>
                                                                <Text style={{ color: '#34D399' }} className="text-[8px] font-black uppercase tracking-[2px] mb-2">
                                                                    {isMe ? 'Te deben' : `Le deben a ${member.name}`}
                                                                </Text>
                                                                {Object.entries(owedBy).map(([debtorId, amount]) => {
                                                                    const debtor = members.find(m => m.id === debtorId);
                                                                    if (!debtor) return null;
                                                                    const canSettle = debtor.id === myUid;
                                                                    return (
                                                                        <TouchableOpacity
                                                                            key={debtorId}
                                                                            activeOpacity={canSettle ? 0.8 : 1}
                                                                            onPress={() => {
                                                                                if (!canSettle) return;
                                                                                setSettleModal({ isOpen: true, memberName: member.name, memberId: member.id, maxAmount: amount, direction: 'owe' });
                                                                            }}
                                                                            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, marginBottom: 4, backgroundColor: isDark ? 'rgba(52,211,153,0.08)' : 'rgba(52,211,153,0.06)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.15)' }}
                                                                        >
                                                                            <Text style={{ color: isDark ? '#6EE7B7' : '#047857' }} className="text-[10px] font-bold">
                                                                                {debtor.id === myUid ? 'Tú' : debtor.name}
                                                                            </Text>
                                                                            <View className="flex-row items-center gap-2">
                                                                                <Text style={{ color: '#34D399' }} className="text-sm font-black">{formatCurrency(amount)}</Text>
                                                                                {canSettle && <Text style={{ color: 'rgba(52,211,153,0.6)' }} className="text-[7px] font-black uppercase">Saldar</Text>}
                                                                            </View>
                                                                        </TouchableOpacity>
                                                                    );
                                                                })}
                                                            </View>
                                                        )}

                                                        {!hasActivity && (
                                                            <View style={{ backgroundColor: isDark ? '#000000' : '#FFFFFF' }} className="self-center px-3 py-1.5 rounded-full my-2 shadow-sm">
                                                                <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-[10px] font-black uppercase tracking-widest text-center">A mano</Text>
                                                            </View>
                                                        )}
                                                    </View>
                                                )}
                                            </LiquidGlass>
                                        </TouchableOpacity>
                                    </ForceTouchGestureHandler>
                                );
                            })}
                        </View>
                    </View>
                </View>

                {/* Todos los Gastos Section */}
                <View>
                    <View style={{ backgroundColor: isDark ? '#000000' : '#FFFFFF' }} className="self-start px-3 py-1.5 rounded-full mb-6 ml-1 shadow-sm">
                        <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-[10px] font-black uppercase tracking-[2.5px]">Historial de Gastos</Text>
                    </View>

                    <View style={{ gap: 12 }}>
                        {
                            (isHistoryExpanded ? groupedExpenses : groupedExpenses.slice(0, 3)).map((item) => {
                                const isMSIGroup = item.type === 'msi_group';
                                const isExpanded = expandedMSIIds.includes(item.id);

                                return (
                                    <View key={item.id} style={{ marginBottom: isMSIGroup && isExpanded ? 0 : 12 }}>
                                        <Pressable
                                            onPress={() => {
                                                if (isMSIGroup) {
                                                    setExpandedMSIIds(prev =>
                                                        prev.includes(item.id)
                                                            ? prev.filter(id => id !== item.id)
                                                            : [...prev, item.id]
                                                    );
                                                } else if (item.type !== 'settlement') {
                                                    setSelectedExpense(item);
                                                }
                                            }}
                                            onLongPress={() => {
                                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
                                                handleDeleteExpense(item);
                                            }}
                                            style={{
                                                backgroundColor: item.type === 'settlement'
                                                    ? isDark ? 'rgba(6, 78, 59, 0.2)' : 'rgba(209, 250, 229, 0.5)'
                                                    : isDark ? '#0A0A0A' : '#FFFFFF',
                                                borderColor: item.type === 'settlement'
                                                    ? isDark ? 'rgba(6, 78, 59, 0.3)' : 'rgba(16, 185, 129, 0.2)'
                                                    : isDark ? '#27272A' : '#E4E4E7'
                                            }}
                                            className="border rounded-[32px] p-5 flex-row items-center shadow-sm active:opacity-90"
                                        >
                                            <View style={{
                                                backgroundColor: item.type === 'settlement'
                                                    ? isDark ? 'rgba(6, 78, 59, 0.3)' : '#D1FAE5'
                                                    : isDark ? '#18181B' : '#F4F4F5',
                                                borderColor: item.type === 'settlement'
                                                    ? isDark ? 'rgba(6, 78, 59, 0.3)' : '#A7F3D0'
                                                    : isDark ? '#27272A' : '#E4E4E7'
                                            }} className="w-12 h-12 rounded-2xl border items-center justify-center mr-4">
                                                {item.type === 'settlement' ? (
                                                    <ArrowRight color="#34D399" size={20} />
                                                ) : isMSIGroup ? (
                                                    <Layers color="#6366F1" size={20} />
                                                ) : (
                                                    <Receipt color="#71717A" size={20} />
                                                )}
                                            </View>

                                            <View className="flex-1">
                                                <View className="flex-row items-center mb-1">
                                                    <Text style={{ color: item.type === 'settlement' ? (isDark ? '#6EE7B7' : '#047857') : (isDark ? '#F4F4F5' : '#18181B') }} className="font-black text-sm tracking-tight mr-2 lowercase">
                                                        {item.name}
                                                    </Text>
                                                    {item.type !== 'settlement' && (
                                                        <View className={`${isMSIGroup ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-emerald-500/10 border-emerald-500/20'} px-2 py-0.5 rounded-lg border`}>
                                                            <Text className={`${isMSIGroup ? 'text-indigo-500' : 'text-emerald-500'} text-[7px] font-black uppercase tracking-widest`}>{item.duration}</Text>
                                                        </View>
                                                    )}
                                                </View>
                                                <Text className="text-zinc-600 text-[10px] font-bold">
                                                    {item.type === 'settlement'
                                                        ? item.duration
                                                        : <>{getDynamicName(item.paidById)} pagó <Text className="text-zinc-400">{formatCurrency(item.totalPaid)}</Text></>
                                                    }
                                                </Text>
                                            </View>

                                            {isMSIGroup ? (
                                                <ChevronDown
                                                    size={16}
                                                    color={isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)'}
                                                    style={{ transform: [{ rotate: isExpanded ? '180deg' : '0deg' }] }}
                                                />
                                            ) : (
                                                <View className="items-end">
                                                    <Text className="text-zinc-500 text-[7px] font-black uppercase tracking-[1.5px] mb-1">
                                                        {item.type === 'settlement' ? 'PAGO' : item.type === 'owe' ? 'DEBES' : item.type === 'receive' ? 'TE DEBEN' : 'PAGASTE'}
                                                    </Text>
                                                    <Text className={`text-base font-black tracking-tighter ${item.type === 'settlement' ? 'text-emerald-400' :
                                                        item.type === 'owe' ? 'text-rose-500' :
                                                            item.type === 'receive' ? 'text-emerald-500' : 'text-zinc-700'
                                                        }`}>
                                                        {item.type === 'settlement' ? formatCurrency(item.userAmount) :
                                                            item.type === 'paid' ? '—' : (item.type === 'owe' ? '-' : '+') + formatCurrency(item.userAmount)}
                                                    </Text>
                                                </View>
                                            )}
                                        </Pressable>

                                        {/* Installment Sub-list */}
                                        {isMSIGroup && isExpanded && (
                                            <View style={{ marginLeft: 64, marginTop: 4, gap: 4 }}>
                                                {item.installments.map((inst: any) => {
                                                    const splits = inst.splits || {};
                                                    const verifications = inst.verifications || {};
                                                    const payerId = inst.paidById;

                                                    let paidCount = 0;
                                                    let verifyingCount = 0;
                                                    let pendingCount = 0;

                                                    Object.keys(splits).forEach(uid => {
                                                        if (uid === payerId) {
                                                            paidCount++; // Payer is always considered paid
                                                        } else {
                                                            const status = verifications[uid]?.status || 'pending';
                                                            if (status === 'paid') paidCount++;
                                                            else if (status === 'verifying') verifyingCount++;
                                                            else pendingCount++;
                                                        }
                                                    });

                                                    return (
                                                        <TouchableOpacity
                                                            key={inst.id}
                                                            onPress={() => setSelectedExpense(inst)}
                                                            className="flex-row justify-between items-center py-3 px-1 border-b border-zinc-500/5"
                                                        >
                                                            <View>
                                                                <Text style={{ color: isDark ? '#A1A1AA' : '#71717A' }} className="text-[10px] font-black uppercase">
                                                                    PAGO MES {inst.installmentIndex + 1}
                                                                </Text>
                                                                <View className="flex-row items-center mt-1 gap-2">
                                                                    <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="text-[9px] font-bold">
                                                                        {format(parseISO(inst.date), "dd MMM yyyy", { locale: es })}
                                                                    </Text>

                                                                    {/* Status Indicators */}
                                                                    <View className="flex-row items-center gap-1">
                                                                        {paidCount > 0 && (
                                                                            <View style={{ backgroundColor: isDark ? 'rgba(52,211,153,0.1)' : 'rgba(52,211,153,0.15)' }} className="px-1.5 py-0.5 rounded-md flex-row items-center gap-1">
                                                                                <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: '#10B981' }} />
                                                                                <Text style={{ color: '#10B981', fontSize: 8, fontWeight: '800' }}>{paidCount}</Text>
                                                                            </View>
                                                                        )}
                                                                        {verifyingCount > 0 && (
                                                                            <View style={{ backgroundColor: isDark ? 'rgba(245,158,11,0.1)' : 'rgba(245,158,11,0.15)' }} className="px-1.5 py-0.5 rounded-md flex-row items-center gap-1">
                                                                                <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: '#F59E0B' }} />
                                                                                <Text style={{ color: '#F59E0B', fontSize: 8, fontWeight: '800' }}>{verifyingCount}</Text>
                                                                            </View>
                                                                        )}
                                                                        {pendingCount > 0 && (
                                                                            <View style={{ backgroundColor: isDark ? 'rgba(161,161,170,0.1)' : 'rgba(161,161,170,0.15)' }} className="px-1.5 py-0.5 rounded-md flex-row items-center gap-1">
                                                                                <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: '#71717A' }} />
                                                                                <Text style={{ color: '#71717A', fontSize: 8, fontWeight: '800' }}>{pendingCount}</Text>
                                                                            </View>
                                                                        )}
                                                                    </View>
                                                                </View>
                                                            </View>
                                                            <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-xs font-black">
                                                                {formatCurrency(inst.totalPaid)}
                                                            </Text>
                                                        </TouchableOpacity>
                                                    );
                                                })}
                                            </View>
                                        )}
                                    </View>
                                );
                            })}
                    </View>

                    {groupedExpenses.length > 3 && (
                        <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() => setIsHistoryExpanded(!isHistoryExpanded)}
                            className="flex-row items-center justify-center py-4 mb-4"
                        >
                            <Text style={{ color: colors.primary }} className="text-[10px] font-black uppercase tracking-[2px] mr-2">
                                {isHistoryExpanded ? 'Ver menos' : `Ver más (${groupedExpenses.length - 3} adicionales)`}
                            </Text>
                            <View style={{ backgroundColor: colors.primary + '20' }} className="w-5 h-5 rounded-full items-center justify-center">
                                {isHistoryExpanded ? <ChevronDown color={colors.primary} size={10} style={{ transform: [{ rotate: '180deg' }] }} /> : <ChevronDown color={colors.primary} size={10} />}
                            </View>
                        </TouchableOpacity>
                    )}
                </View>
            </ScrollView >

            {/* Persistent Bottom "Add Expense" Button */}
            <View style={[s.fabContainer, { bottom: Platform.OS === 'ios' ? 24 : 24 }]}>
                <View style={[
                    s.fabBackground,
                    {
                        height: Platform.OS === 'ios' ? 60 : 64,
                        backgroundColor: isDark ? '#000000' : '#FFFFFF',
                        opacity: members.length <= 1 ? 0.5 : 1
                    }
                ]}>
                    <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => members.length > 1 && setIsAddModalOpen(true)}
                        style={s.fabPressable}
                        disabled={members.length <= 1}
                    >
                        <Text style={[s.fabText, { fontSize: 13, letterSpacing: 2, color: isDark ? '#FFFFFF' : '#000000' }]}>
                            {members.length <= 1 ? 'INVITA A ALGUIEN PARA EMPEZAR' : 'AÑADIR GASTO'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View >

            <AddExpenseModal
                isOpen={isAddModalOpen}
                onClose={() => {
                    setIsAddModalOpen(false);
                    setExpenseToEdit(null);
                }}
                members={members}
                groupId={id as string}
                currentUserId={myUid}
                expenseToEdit={expenseToEdit}
                onSave={async (data) => {
                    if (!group || !group.id) return;
                    try {
                        const batch = writeBatch(db);
                        const expenseRef = doc(db, 'shared_transactions', data.id);
                        const groupRef = doc(db, 'groups', group.id);

                        if (expenseToEdit) {
                            // No longer need to reverse balances manually, 
                            // as they are calculated live from the history.
                        }

                        // Apply new transaction (balances will update live)

                        if (data.isMSI && !expenseToEdit) {
                            const months = data.totalMonths || 1;
                            const monthlyAmount = data.totalPaid / months;
                            const monthlyUserAmount = data.userAmount / months;

                                const monthOffset = (data.paymentDay && data.paymentDay < new Date(data.date + 'T12:00:00').getDate()) ? 1 : 0;

                                for (let i = 0; i < months; i++) {
                                    const installmentId = `${data.id}_${i}`;
                                    const installmentRef = doc(db, 'shared_transactions', installmentId);

                                    const dateObj = new Date(data.date + 'T12:00:00');
                                    dateObj.setMonth(dateObj.getMonth() + i + monthOffset);
                                    if (data.paymentDay) {
                                        const lastDay = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0).getDate();
                                        dateObj.setDate(Math.min(data.paymentDay, lastDay));
                                    }

                                    const installmentSplits: Record<string, number> = {};
                                    Object.entries(data.splits || {}).forEach(([uid, amt]) => {
                                        installmentSplits[uid] = (Number(amt) || 0) / months;
                                    });

                                    batch.set(installmentRef, {
                                        ...data,
                                        id: installmentId,
                                        name: `${data.name} (${i + 1}/${months})`,
                                        totalPaid: monthlyAmount,
                                        userAmount: monthlyUserAmount,
                                        splits: installmentSplits,
                                        date: dateObj.toISOString().split('T')[0],
                                        groupId: group.id,
                                        members: group.members,
                                        description: `${data.name} (${i + 1}/${months})`,
                                        amount: monthlyAmount,
                                        installmentIndex: i,
                                        parentExpenseId: data.id
                                    });
                                }

                                // Calculate the official start date for the commitment (matches the first installment)
                                const firstInstallmentDate = new Date(data.date + 'T12:00:00');
                                firstInstallmentDate.setMonth(firstInstallmentDate.getMonth() + monthOffset);
                                if (data.paymentDay) {
                                    const lastDay = new Date(firstInstallmentDate.getFullYear(), firstInstallmentDate.getMonth() + 1, 0).getDate();
                                    firstInstallmentDate.setDate(Math.min(data.paymentDay, lastDay));
                                }
                                const commitmentStartDate = firstInstallmentDate.toISOString().split('T')[0];

                                // Create commitments for all involved users
                                Object.entries(data.splits || {}).forEach(([uid, amt]) => {
                                    const commitmentAmt = Number(amt) || 0;
                                    if (commitmentAmt > 0) {
                                        const commitRef = doc(db, 'commitments', `${uid}_${data.id}`);
                                        batch.set(commitRef, {
                                            userId: uid,
                                            name: data.name,
                                            type: 'debt',
                                            totalAmount: commitmentAmt,
                                            monthlyAmount: commitmentAmt / months,
                                            totalMonths: months,
                                            startDate: firstInstallmentDate,
                                            nextPaymentDate: firstInstallmentDate,
                                            active: true,
                                            isShared: true,
                                            source: 'hub',
                                            groupId: group.id,
                                            groupName: group.name,
                                            parentExpenseId: data.id,
                                            createdAt: new Date().toISOString()
                                        });
                                    }
                                });
                        } else {
                            batch.set(expenseRef, {
                                ...data,
                                groupId: group.id,
                                members: group.members,
                                description: data.name,
                                amount: data.totalPaid
                            }, { merge: true });
                        }

                        await batch.commit();
                    } catch (e) {
                        console.error(e);
                        Alert.alert("Error", "No se pudo guardar el gasto");
                    }
                }}
            />

            <ExpenseDetailModal
                isOpen={!!selectedExpense}
                onClose={() => setSelectedExpense(null)}
                expense={selectedExpense}
                currentUserId={myUid}
                groupId={group?.id}
                members={members}
                onEdit={handleEditExpense}
                onDelete={handleDeleteExpense}
                onUpdateExpense={(updated) => {
                    setSelectedExpense(updated);
                    // Actualizar también en el historial si es necesario, 
                    // aunque el listener de Firestore lo hará eventualmente.
                }}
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
                isCreator={isCreator}
                initialData={{
                    name: groupName,
                    type: groupType,
                    avatar: groupAvatar,
                    simplifyDebts: group?.simplifyDebts ?? false,
                }}
                onSave={async (data) => {
                    if (group) {
                        try {
                            if (typeof updateGroup !== 'function') {
                                console.error("❌ updateGroup is not a function!", updateGroup);
                                Alert.alert("Error", "No se pudo actualizar el grupo. Intente reiniciar la app.");
                                return;
                            }
                            await updateGroup({
                                ...group,
                                name: data.name,
                                type: data.type,
                                avatar: data.avatar,
                                simplifyDebts: data.simplifyDebts,
                            });
                            setIsEditModalOpen(false);
                        } catch (error) {
                            console.error("❌ Error updating group:", error);
                            Alert.alert("Error", "Hubo un problema al guardar los cambios.");
                        }
                    }
                }}
                onDelete={handleDeleteGroup}
            />

            <SettleSelectionModal
                isOpen={isSettleSelectionOpen}
                onClose={() => setIsSettleSelectionOpen(false)}
                debts={displayDebts}
                members={members}
                myUid={myUid}
                onSelectDebt={(member, amount, direction) => {
                    setIsSettleSelectionOpen(false);
                    // Pequeño delay para evitar que los modals choquen en iOS
                    setTimeout(() => {
                        setSettleModal({
                            isOpen: true,
                            memberName: member.name,
                            memberId: member.id,
                            maxAmount: amount,
                            direction: direction
                        });
                    }, 300);
                }}
            />

            <SettlePaymentModal
                isOpen={settleModal.isOpen}
                onClose={() => setSettleModal(prev => ({ ...prev, isOpen: false }))}
                memberName={settleModal.memberName}
                maxAmount={settleModal.maxAmount}
                direction={settleModal.direction}
                onSettle={handleSettle}
            />
        </View >
    );
}

function InviteLinkModal({ isOpen, onClose, groupId }: { isOpen: boolean, onClose: () => void, groupId: string }) {
    const { colors, isDark } = useTheme();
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
                <View
                    style={{
                        backgroundColor: isDark ? 'rgba(24, 24, 27, 0.5)' : '#F4F4F5',
                        borderColor: isDark ? '#27272A' : '#E4E4E7'
                    }}
                    className="border rounded-[28px] p-6 items-center"
                >
                    <View
                        style={{
                            backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                            borderColor: isDark ? '#27272A' : '#E4E4E7'
                        }}
                        className="w-16 h-16 rounded-full items-center justify-center mb-6 border"
                    >
                        <Share2 color={isDark ? "#A1A1AA" : "#71717A"} size={32} />
                    </View>

                    <View style={{ backgroundColor: isDark ? '#000000' : '#FFFFFF' }} className="self-center px-3 py-1.5 rounded-full mb-4 shadow-sm">
                        <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }} className="text-[10px] font-black uppercase tracking-[2.5px]">Link de Invitación</Text>
                    </View>

                    <View
                        style={{
                            backgroundColor: isDark ? 'rgba(0, 0, 0, 0.4)' : '#FFFFFF',
                            borderColor: isDark ? '#27272A' : '#E4E4E7'
                        }}
                        className="border rounded-2xl w-full flex-row items-center px-4 py-4 mb-8"
                    >
                        <Text style={{ color: isDark ? '#A1A1AA' : '#71717A' }} className="font-bold flex-1 text-xs" numberOfLines={1}>
                            {inviteLink}
                        </Text>
                        <Pressable
                            onPress={handleCopy}
                            style={({ pressed }) => ({
                                opacity: pressed ? 0.5 : 1,
                                backgroundColor: isDark ? '#27272A' : '#F4F4F5'
                            })}
                            className="p-2 rounded-xl"
                        >
                            <Copy color={isDark ? "#FFFFFF" : "#000000"} size={16} />
                        </Pressable>
                    </View>

                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleShare}
                        style={{
                            backgroundColor: isDark ? '#FFFFFF' : '#000000'
                        }}
                        className="w-full py-5 rounded-[24px] items-center justify-center"
                    >
                        <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-black uppercase tracking-widest text-xs">Compartir Link</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal >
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
