import * as React from 'react';
import { View, Text, TextInput, Animated, Pressable, ScrollView, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { Modal } from '../ui/Modal';
import { LiquidGlass } from '../ui/LiquidGlass';
import {
    FileText,
    DollarSign,
    Check,
    ChevronDown,
    Percent,
    CalendarDays,
} from 'lucide-react-native';
import { formatCurrency } from '../../utils/currency';
import { Calendar } from 'react-native-calendars';
import { useTheme } from '../../context/ThemeContext';
import { NotificationService } from '../../services/notifications/NotificationService';

interface Participant {
    id: string;
    name: string;
    initials: string;
    included: boolean;
    exactAmount: string;
    percentage: string;
}

interface AddExpenseModalProps {
    isOpen: boolean;
    onClose: () => void;
    members: { id: string; name: string; initials: string }[];
    groupId: string;
    currentUserId?: string;  // UID del usuario actual para preseleccionar como pagador
    expenseToEdit?: any;
    onSave?: (data: any) => void;
}

type SplitMethod = 'Iguales' | 'Exactas' | 'Porcentajes';

export function AddExpenseModal({ isOpen, onClose, members, groupId, currentUserId, expenseToEdit, onSave }: AddExpenseModalProps) {
    const { colors, isDark } = useTheme();
    const [title, setTitle] = React.useState('');
    const [amount, setAmount] = React.useState('');
    const [splitMethod, setSplitMethod] = React.useState<SplitMethod>('Iguales');
    // Default payer = current user (if found in members list), otherwise first member
    const defaultPayerId = currentUserId && members.some(m => m.id === currentUserId)
        ? currentUserId
        : (members[0]?.id ?? '');
    const [paidById, setPaidById] = React.useState(defaultPayerId);
    const [showPayerPicker, setShowPayerPicker] = React.useState(false);
    const [showMemberPicker, setShowMemberPicker] = React.useState(false);
    const [isMSI, setIsMSI] = React.useState(false);
    const [totalMonths, setTotalMonths] = React.useState('');
    const [paymentDay, setPaymentDay] = React.useState('');
    const monthsRef = React.useRef<TextInput>(null);
    const dayRef = React.useRef<TextInput>(null);

    const initialDateStr = new Date().toISOString().split('T')[0];
    const [expenseDate, setExpenseDate] = React.useState(initialDateStr);
    const [showCalendar, setShowCalendar] = React.useState(false);

    const [participants, setParticipants] = React.useState<Participant[]>(
        members.map(m => ({ id: m.id, name: m.name, initials: m.initials, included: true, exactAmount: '', percentage: '' }))
    );

    // FIX 1: Se agregó 'members' a las dependencias para evitar que participants quede vacío
    React.useEffect(() => {
        if (isOpen) {
            if (expenseToEdit) {
                setTitle(expenseToEdit.name || '');
                setAmount(String(expenseToEdit.totalPaid || ''));
                setSplitMethod(expenseToEdit.splitMethod || 'Iguales');
                setPaidById(expenseToEdit.paidById || defaultPayerId);
                const isExpenseMSI = expenseToEdit.duration && expenseToEdit.duration !== 'PAGO ÚNICO';
                setIsMSI(isExpenseMSI);
                setTotalMonths(expenseToEdit.duration ? expenseToEdit.duration.split(' ')[0] : '');
                setPaymentDay(isExpenseMSI ? String(expenseToEdit.paymentDay || '') : '');
                setExpenseDate(expenseToEdit.date || new Date().toISOString().split('T')[0]);
                setParticipants(members.map(m => ({
                    id: m.id,
                    name: m.name,
                    initials: m.initials,
                    included: true,
                    exactAmount: '',
                    percentage: ''
                })));
            } else {
                setTitle('');
                setAmount('');
                setSplitMethod('Iguales');
                setPaidById(defaultPayerId);
                setShowPayerPicker(false);
                setIsMSI(false);
                setTotalMonths('');
                // Default payment day to current day
                setPaymentDay(String(new Date().getDate()));
                setExpenseDate(new Date().toISOString().split('T')[0]);
                setShowCalendar(false);
                setParticipants(members.map(m => ({ id: m.id, name: m.name, initials: m.initials, included: true, exactAmount: '', percentage: '' })));
            }
        }
    }, [isOpen, members, expenseToEdit]);

    // Keep paymentDay in sync with expenseDate if it hasn't been manually changed much? 
    // Actually, just defaulting it once is probably enough, but let's update it if user changes expenseDate while MSI is off or just started.
    React.useEffect(() => {
        if (!expenseToEdit && !paymentDay) {
            const day = expenseDate.split('-')[2];
            if (day) setPaymentDay(String(parseInt(day, 10)));
        }
    }, [expenseDate]);

    const parsedTotal = parseFloat(amount) || 0;

    const calculatedSplits = React.useMemo(() => {
        const splits: Record<string, number> = {};
        if (parsedTotal === 0) { participants.forEach(p => (splits[p.id] = 0)); return splits; }
        if (splitMethod === 'Iguales') {
            const count = participants.filter(p => p.included).length;
            const per = count > 0 ? parsedTotal / count : 0;
            participants.forEach(p => (splits[p.id] = p.included ? per : 0));
        } else if (splitMethod === 'Exactas') {
            participants.forEach(p => (splits[p.id] = p.included ? parseFloat(p.exactAmount) || 0 : 0));
        } else {
            participants.forEach(p => (splits[p.id] = p.included ? ((parseFloat(p.percentage) || 0) / 100) * parsedTotal : 0));
        }
        return splits;
    }, [parsedTotal, splitMethod, participants]);

    const toggle = (id: string) => setParticipants(prev => prev.map(p => p.id === id ? { ...p, included: !p.included } : p));
    const toggleAll = () => {
        const allIn = participants.every(p => p.included);
        setParticipants(prev => prev.map(p => ({ ...p, included: !allIn })));
    };
    const changeField = (id: string, field: 'exactAmount' | 'percentage', v: string) =>
        setParticipants(prev => prev.map(p => p.id === id ? { ...p, [field]: v } : p));

    const payer = members.find(m => m.id === paidById) ?? members[0];
    const allIncluded = participants.every(p => p.included);
    const includedCount = participants.filter(p => p.included).length;

    let validationError: string | null = null;
    if (splitMethod === 'Exactas') {
        const sum = Object.values(calculatedSplits).reduce((a, b) => a + b, 0);
        const rem = parsedTotal - sum;
        if (parsedTotal > 0 && Math.abs(rem) > 0.01)
            validationError = rem < 0 ? `Sobran ${formatCurrency(Math.abs(rem))}` : `Faltan ${formatCurrency(rem)}`;
    } else if (splitMethod === 'Porcentajes') {
        const sum = participants.reduce((a, p) => a + (p.included ? parseFloat(p.percentage) || 0 : 0), 0);
        const rem = 100 - sum;
        if (parsedTotal > 0 && Math.abs(rem) > 0.01)
            validationError = rem < 0 ? `Sobra ${Math.abs(rem).toFixed(0)}%` : `Faltan ${rem.toFixed(0)}%`;
    }

    let isMsiValid = true;
    if (isMSI && !validationError) {
        const m = parseInt(totalMonths, 10);
        const d = parseInt(paymentDay, 10);

        if (totalMonths.trim() !== '' && (isNaN(m) || m <= 1)) {
            validationError = 'Ingresa un número de meses válido (> 1)';
        } else if (paymentDay.trim() !== '' && (isNaN(d) || d < 1 || d > 31)) {
            validationError = 'Ingresa un día de pago válido (1-31)';
        }

        if (totalMonths.trim() === '' || paymentDay.trim() === '') {
            isMsiValid = false;
        }
    }

    const canSave = !!title && parsedTotal > 0 && !validationError && (!isMSI || isMsiValid);

    // Convert YYYY-MM-DD back to localized format roughly tracking es-MX (DD/MM/YYYY)
    const [y, m, d] = expenseDate.split('-');
    const formattedExpenseDate = `${d}/${m}/${y}`;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={expenseToEdit ? "Editar Gasto" : "Añadir un gasto"}>

            {/* Spacer for extra top padding requested by user */}
            <View style={{ height: 32 }} />

            {/* DESCRIPTION */}
            <View style={[s.inputRow, { borderBottomColor: isDark ? '#3F3F46' : '#E4E4E7' }]}>
                <View style={[s.iconBox, { backgroundColor: isDark ? '#1A1A1A' : '#F4F4F5', borderColor: isDark ? '#3F3F46' : '#E4E4E7' }]}>
                    <FileText color={isDark ? "#71717A" : "#A1A1AA"} size={18} />
                </View>
                <TextInput
                    style={[
                        s.inputText,
                        { color: isDark ? '#E0E0E0' : '#18181B' },
                        !title && { paddingBottom: 6 } // Solo cuando está el placeholder
                    ]}
                    placeholder="Introduce una descripción"
                    placeholderTextColor={isDark ? "#3F3F46" : "#A1A1AA"}
                    value={title}
                    onChangeText={setTitle}
                    returnKeyType="next"
                />
            </View>

            {/* AMOUNT */}
            <View style={[s.inputRow, { marginBottom: 28, borderBottomColor: isDark ? '#3F3F46' : '#E4E4E7' }]}>
                <View style={[s.iconBox, { backgroundColor: isDark ? '#1A1A1A' : '#F4F4F5', borderColor: isDark ? '#3F3F46' : '#E4E4E7' }]}>
                    <DollarSign color={isDark ? "#71717A" : "#A1A1AA"} size={18} />
                </View>
                <TextInput
                    style={[s.inputText, s.amountText, { color: isDark ? '#E0E0E0' : '#18181B' }]}
                    placeholder="0.00"
                    placeholderTextColor={isDark ? "#27272A" : "#E4E4E7"}
                    keyboardType="decimal-pad"
                    value={amount}
                    onChangeText={setAmount}
                />
            </View>

            {/* DIVIDER */}
            <View style={[s.divider, { backgroundColor: isDark ? '#3F3F46' : '#F4F4F5' }]} />

            {/* DATE */}
            <Pressable
                onPress={() => setShowCalendar(!showCalendar)}
                style={({ pressed }) => [s.dateRow, pressed && { opacity: 0.7 }]}
            >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <CalendarDays color={isDark ? "#52525B" : "#A1A1AA"} size={13} />
                    <Text style={s.dateText}>  El día  </Text>
                    <Text style={[s.dateValue, { color: isDark ? '#E0E0E0' : '#18181B' }]}>{formattedExpenseDate}</Text>
                </View>
            </Pressable>

            {/* INLINE CALENDAR PICKER */}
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

            <View style={{ height: 16 }} />

            {/* PAGADO POR sentence */}
            <View style={s.sentenceRow}>
                <Text style={s.sentenceText}>Pagado por </Text>
                <Pressable
                    onPress={() => { setShowPayerPicker(v => !v); setShowMemberPicker(false); }}
                    style={({ pressed }) => [
                        s.sentenceBtn,
                        { backgroundColor: isDark ? '#1A1A1A' : '#F4F4F5', borderColor: isDark ? '#3F3F46' : '#E4E4E7' },
                        pressed && { opacity: 0.7 }
                    ]}
                >
                    <Text style={[s.sentenceBtnText, { color: isDark ? '#E0E0E0' : '#18181B' }]}>{payer?.name === 'Tú' ? 'ti' : payer?.name}</Text>
                </Pressable>
                <Text style={s.sentenceText}> entre </Text>
                <Pressable
                    onPress={() => { setShowMemberPicker(v => !v); setShowPayerPicker(false); }}
                    style={({ pressed }) => [
                        s.sentenceBtn,
                        { backgroundColor: isDark ? '#1A1A1A' : '#F4F4F5', borderColor: isDark ? '#3F3F46' : '#E4E4E7' },
                        pressed && { opacity: 0.7 }
                    ]}
                >
                    <Text style={[s.sentenceBtnText, { color: isDark ? '#E0E0E0' : '#18181B' }]}>{allIncluded ? 'todos' : `${includedCount} personas`}</Text>
                </Pressable>
            </View>

            {/* Payer picker as Pills */}
            {showPayerPicker && (
                <View style={[s.memberSection, { marginTop: 0 }]}>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={s.memberChipsScroll}
                        style={{ minHeight: 60, width: '100%', paddingBottom: 10 }}
                    >
                        {members.map(m => {
                            const isActive = paidById === m.id;
                            return (
                                <TouchableOpacity
                                    key={m.id}
                                    onPress={() => { setPaidById(m.id); setShowPayerPicker(false); }}
                                    activeOpacity={0.7}
                                    style={[
                                        s.memberChip,
                                        { backgroundColor: isDark ? '#1A1A1A' : '#F4F4F5', borderColor: isDark ? '#3F3F46' : '#E4E4E7' },
                                        isActive && (isDark ? { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' } : { backgroundColor: '#000000', borderColor: '#000000' }),
                                    ]}
                                >
                                    <Text style={[
                                        s.memberChipText,
                                        { color: isDark ? '#A1A1AA' : '#71717A' },
                                        isActive && (isDark ? { color: '#000000', fontWeight: '800' } : { color: '#FFFFFF', fontWeight: '800' })
                                    ]}>
                                        {m.name === 'Tú' ? 'Tú' : m.name}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>
            )}

            {/* Member inclusion picker */}
            <View style={s.memberSection}>
                <Text style={s.sectionLabel}>¿Entre quiénes?</Text>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={s.memberChipsScroll}
                    style={{ minHeight: 60, width: '100%', paddingBottom: 10 }}
                >
                    {participants.map(p => {
                        const isActive = p.included;
                        return (
                            <TouchableOpacity
                                key={p.id}
                                onPress={() => toggle(p.id)}
                                activeOpacity={0.7}
                                style={[
                                    s.memberChip,
                                    { backgroundColor: isDark ? '#1A1A1A' : '#F4F4F5', borderColor: isDark ? '#3F3F46' : '#E4E4E7' },
                                    isActive && (isDark ? { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' } : { backgroundColor: '#000000', borderColor: '#000000' }),
                                ]}
                            >
                                <Text style={[
                                    s.memberChipText,
                                    { color: isDark ? '#A1A1AA' : '#71717A' },
                                    isActive && (isDark ? { color: '#000000', fontWeight: '800' } : { color: '#FFFFFF', fontWeight: '800' })
                                ]}>
                                    {p.name}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>

            <View style={{ height: 16 }} />

            {/* SPLIT TABS */}
            <View style={s.tabsRow}>
                {(['Iguales', 'Exactas', 'Porcentajes'] as SplitMethod[]).map(m => (
                    <Pressable
                        key={m}
                        onPress={() => setSplitMethod(m)}
                        style={({ pressed }) => [s.tab, splitMethod === m && s.tabActive, pressed && { opacity: 0.8 }]}
                    >
                        <Text style={[
                            s.tabText,
                            splitMethod === m && (isDark ? { color: '#FFFFFF', fontWeight: '900' } : { color: '#000000', fontWeight: '900' })
                        ]}>
                            {m === 'Iguales' ? 'Iguales (=)' : m === 'Exactas' ? 'Exactas ($)' : 'Porcentajes (%)'}
                        </Text>
                    </Pressable>
                ))}
            </View>

            {validationError && (
                <View style={s.errorBanner}>
                    <Text style={s.errorText}>{validationError}</Text>
                </View>
            )}

            {/* PARTICIPANTS LIST */}
            {participants.map(p => (
                <View key={p.id} style={[s.partRow, { borderBottomColor: isDark ? '#3F3F46' : '#D4D4D8' }]}>
                    <View style={[
                        s.partAvatar,
                        { backgroundColor: isDark ? '#1A1A1A' : '#F4F4F5' },
                        p.included && (isDark ? { borderColor: '#FFFFFF' } : { borderColor: '#000000' }),
                        !p.included && { borderColor: isDark ? '#3F3F46' : '#E4E4E7' }
                    ]}>
                        <Text style={[
                            s.partInitial,
                            p.included && (isDark ? { color: '#FFFFFF' } : { color: '#000000' }),
                            !p.included && { color: isDark ? '#3F3F46' : '#A1A1AA' }
                        ]}>{p.initials}</Text>
                    </View>

                    <Text style={[s.partName, { color: isDark ? '#E0E0E0' : '#18181B' }, !p.included && { color: isDark ? '#4B5563' : '#A1A1AA', textDecorationLine: 'line-through' }]}>{p.name}</Text>

                    <View style={s.partRight}>
                        {splitMethod === 'Exactas' && p.included && (
                            <TextInput
                                style={[s.partInput, { borderBottomColor: isDark ? '#3F3F46' : '#E4E4E7' }]}
                                placeholder="0.00"
                                placeholderTextColor={isDark ? "#3F3F46" : "#A1A1AA"}
                                keyboardType="decimal-pad"
                                value={p.exactAmount}
                                onChangeText={v => changeField(p.id, 'exactAmount', v)}
                            />
                        )}
                        {splitMethod === 'Porcentajes' && p.included && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 10 }}>
                                <TextInput
                                    style={[s.partInput, { color: '#60A5FA', width: 40, borderBottomColor: isDark ? '#3F3F46' : '#E4E4E7' }]}
                                    placeholder="0"
                                    placeholderTextColor={isDark ? "#3F3F46" : "#A1A1AA"}
                                    keyboardType="numeric"
                                    value={p.percentage}
                                    onChangeText={v => changeField(p.id, 'percentage', v)}
                                />
                                <Text style={{ color: '#71717A', fontWeight: '700', fontSize: 12 }}>%</Text>
                            </View>
                        )}
                        <Text style={[s.partAmount, { color: isDark ? '#9CA3AF' : '#71717A' }, !p.included && { color: isDark ? '#27272A' : '#E4E4E7' }]}>
                            {formatCurrency(calculatedSplits[p.id] ?? 0)}
                        </Text>
                    </View>
                </View>
            ))}

            <View style={{ height: 40 }} />

            {/* MSI */}
            <Pressable onPress={() => setIsMSI(v => !v)} style={({ pressed }) => [{ marginTop: 0 }, pressed && { opacity: 0.9 }]}>
                <View style={[s.msiCard, { backgroundColor: isDark ? '#121212' : '#F9FAFB', borderWidth: 1, borderColor: isDark ? '#27272A' : '#E4E4E7' }]}>
                    <View style={s.msiRow}>
                        <View style={[s.msiIcon, isMSI ? { backgroundColor: '#10B981' } : { backgroundColor: isDark ? '#1A1A1A' : '#E4E4E7' }]}>
                            <Percent color={isMSI ? '#000' : (isDark ? '#52525B' : '#71717A')} size={16} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={[s.msiTitle, { color: isDark ? '#E0E0E0' : '#18181B' }]}>Pagar a meses (MSI)</Text>
                            <Text style={s.msiSub}>Divide el pago en plan de mensualidades</Text>
                        </View>
                        <Switch
                            value={isMSI}
                            onValueChange={setIsMSI}
                            trackColor={{ false: isDark ? '#27272A' : '#E4E4E7', true: '#10B981' }}
                            thumbColor="white"
                        />
                    </View>
                </View>
            </Pressable>

            {isMSI && (
                <View style={[s.msiExpanded, { backgroundColor: isDark ? 'rgba(16,185,129,0.06)' : 'rgba(16,185,129,0.03)', borderColor: isDark ? 'rgba(16,185,129,0.25)' : 'rgba(16,185,129,0.15)' }]}>
                    <Pressable onPress={() => monthsRef.current?.focus()} style={s.msiFieldRow}>
                        <Text style={s.msiFieldLabel}>Meses</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                            <TextInput
                                ref={monthsRef}
                                style={s.msiFieldInput}
                                value={totalMonths}
                                onChangeText={setTotalMonths}
                                keyboardType="numeric"
                                placeholder="3"
                                placeholderTextColor={isDark ? "#3F3F46" : "#A1A1AA"}
                            />
                            <Text style={s.msiFieldUnit}>meses</Text>
                        </View>
                    </Pressable>
                    <Pressable onPress={() => dayRef.current?.focus()} style={[s.msiFieldRow, { borderTopWidth: 1, borderTopColor: isDark ? 'rgba(16,185,129,0.15)' : 'rgba(16,185,129,0.08)' }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <CalendarDays color="#10B981" size={14} />
                            <Text style={s.msiFieldLabel}>Día de pago</Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                            <Text style={s.msiFieldUnit}>día </Text>
                            <TextInput
                                ref={dayRef}
                                style={s.msiFieldInput}
                                value={paymentDay}
                                onChangeText={setPaymentDay}
                                keyboardType="numeric"
                                placeholder="15"
                                placeholderTextColor={isDark ? "#3F3F46" : "#A1A1AA"}
                            />
                        </View>
                    </Pressable>
                </View>
            )}

            {/* SAVE */}
            <View style={{ marginTop: 24 }}>
                <Pressable
                    onPress={() => {
                        if (canSave) {
                            const myParticipant = participants.find(p => p.name === 'Tú' || p.name === 'Yo');
                            const myShare = myParticipant ? (calculatedSplits[myParticipant.id] || 0) : 0;
                            const payerName = members.find(m => m.id === paidById)?.name || 'Tú';
                            const isUserPayer = payerName === 'Tú' || payerName === 'Yo';

                            let type: 'owe' | 'receive' | 'paid' = 'paid';
                            let userAmount = 0;

                            if (isUserPayer) {
                                // I paid. Others owe me = totalPaid - myShare
                                userAmount = parsedTotal - myShare;
                                type = userAmount > 0 ? 'receive' : 'paid';
                            } else {
                                // Someone else paid. I owe myShare.
                                userAmount = myShare;
                                type = userAmount > 0 ? 'owe' : 'paid';
                            }

                            // Create a map of member names to how much they owe/are owed for this expense
                            // In this simplified model, we track how much they OWE if someone else paid, 
                            // or how much they ARE OWED if they paid.
                            const memberSplits: Record<string, number> = {};
                            participants.forEach(p => {
                                memberSplits[p.id] = calculatedSplits[p.id] || 0;
                            });

                            const expenseData = {
                                id: expenseToEdit?.id || String(Date.now()),
                                name: title,
                                totalPaid: parsedTotal,
                                paidBy: payerName,
                                paidById: paidById,
                                duration: isMSI ? `${totalMonths} MESES` : 'PAGO ÚNICO',
                                isMSI,
                                paymentDay: isMSI ? parseInt(paymentDay, 10) : null,
                                totalMonths: isMSI ? parseInt(totalMonths, 10) : null,
                                type,
                                userAmount,
                                splits: memberSplits,
                                groupId,
                                date: expenseDate
                            };

                            onSave?.(expenseData);

                            // Send push notification to group members
                            if (!expenseToEdit) {
                                NotificationService.notifyGroupMembers(
                                    groupId,
                                    paidById,
                                    "Nuevo gasto en el grupo 💸",
                                    `${payerName} agregó "${title}" por ${formatCurrency(parsedTotal)}`
                                ).catch(err => console.error("Notification error:", err));
                            }

                            onClose();
                        }
                    }}
                    disabled={!canSave}
                    style={[
                        s.saveBtn,
                        { backgroundColor: isDark ? '#FFFFFF' : '#000000', shadowColor: isDark ? '#FFFFFF' : '#000000' },
                        !canSave && { backgroundColor: isDark ? '#27272A' : '#E4E4E7', shadowOpacity: 0 }
                    ]}
                >
                    <Text style={[s.saveBtnText, { color: isDark ? '#000000' : '#FFFFFF' }, !canSave && { color: '#6B7280' }]}>
                        {expenseToEdit ? "Guardar Cambios" : "Añadir"}
                    </Text>
                </Pressable>
            </View>

        </Modal>
    );
}

const s = StyleSheet.create({
    withRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
    label: { color: '#9CA3AF', fontSize: 13, fontWeight: '600', marginBottom: 0 },
    chip: {
        backgroundColor: '#1A1A1A',
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: '#3F3F46',
    },
    chipText: { color: '#E0E0E0', fontSize: 13, fontWeight: '600' },

    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#3F3F46',
        paddingBottom: 16,
        marginBottom: 22,
    },
    iconBox: {
        width: 38,
        height: 38,
        borderRadius: 11,
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#3F3F46',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
        flexShrink: 0,
    },
    inputText: {
        flex: 1,
        color: '#E0E0E0',
        fontSize: 17,
        fontWeight: '500',
        paddingVertical: 0,
    },
    amountText: {
        fontSize: 42,
        fontWeight: '700',
        letterSpacing: -1.5,
        lineHeight: 50,
    },

    divider: { height: 1, backgroundColor: '#3F3F46', marginBottom: 20 },

    dateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 28 },
    dateText: { color: '#71717A', fontSize: 13, fontWeight: '500' },
    dateValue: { color: '#E0E0E0', fontSize: 13, fontWeight: '700' },

    calendarWrapper: {
        backgroundColor: '#1A1A1A',
        borderRadius: 16,
        padding: 8,
        marginTop: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#27272A',
        overflow: 'hidden',
    },

    sentenceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        rowGap: 8,
        columnGap: 5,
        marginBottom: 24,
    },
    sentenceText: { color: '#6B7280', fontSize: 14 },
    sentenceBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1A1A',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderWidth: 1,
        borderColor: '#3F3F46',
    },
    sentenceBtnText: { color: '#E0E0E0', fontSize: 14, fontWeight: '700' },

    // FIX 4: Se eliminó el gap para usar marginRight en los hijos
    memberChipsScroll: {
        paddingRight: 20,
        flexDirection: 'row',
        alignItems: 'center',
    },
    memberSection: {
        marginTop: 8,
        marginBottom: 8,
    },
    sectionLabel: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 12,
    },

    memberChip: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center', // Fix text vertical centering
        paddingHorizontal: 18,
        height: 42, // Explicit fixed height for perfect pill rendering
        borderRadius: 21, // Half of height for perfect circle caps
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#3F3F46',
        marginRight: 10,
    },
    memberChipOn: {
        backgroundColor: '#FFFFFF', // Blanco cuando está prendido
        borderColor: '#FFFFFF',
    },
    memberChipText: {
        color: '#A1A1AA', // Texto gris para contraste
        fontSize: 14,
        fontWeight: '600',
    },
    memberChipTextOn: {
        color: '#000000', // Texto negro al encender
        fontWeight: '800',
    },

    tabsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 24,
        marginBottom: 20
    },
    tab: {
        paddingVertical: 12,
        paddingHorizontal: 4,
    },
    tabActive: {
        // purely text-driven now
    },
    tabText: {
        fontSize: 12, // Reduced size as requested
        fontWeight: '700',
        color: '#71717A',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    tabTextActive: {
        color: '#FFFFFF',
        fontWeight: '900',
    },

    errorBanner: {
        backgroundColor: 'rgba(244,63,94,0.1)',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: 'rgba(244,63,94,0.2)',
    },
    errorText: { color: '#F43F5E', fontSize: 12, fontWeight: '700', textAlign: 'center' },

    partRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#3F3F46',
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 11,
    },
    checkboxOn: { backgroundColor: '#10B981', borderColor: '#10B981' },
    checkboxOff: { backgroundColor: 'transparent', borderColor: '#3F3F46' },
    partAvatar: {
        width: 30, height: 30, borderRadius: 15,
        backgroundColor: '#1A1A1A',
        borderWidth: 1, borderColor: '#3F3F46',
        alignItems: 'center', justifyContent: 'center', marginRight: 10,
    },
    partInitial: { color: '#9CA3AF', fontSize: 11, fontWeight: '800' },
    partName: { flex: 1, color: '#E0E0E0', fontSize: 14, fontWeight: '600' },
    partNameOff: { color: '#4B5563', textDecorationLine: 'line-through' },
    partRight: { flexDirection: 'row', alignItems: 'center' },
    partInput: {
        color: '#34D399',
        fontWeight: '700',
        fontSize: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#3F3F46',
        paddingVertical: 2,
        minWidth: 55,
        textAlign: 'right',
        marginRight: 10,
    },
    partAmount: { color: '#9CA3AF', fontSize: 14, fontWeight: '700', minWidth: 60, textAlign: 'right' },

    msiCard: { borderRadius: 18, padding: 16 },
    msiRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
    msiIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center' },
    msiIconOn: { backgroundColor: '#10B981' },
    msiTitle: { color: '#E0E0E0', fontSize: 14, fontWeight: '700', marginBottom: 1 },
    msiSub: { color: '#6B7280', fontSize: 11 },
    msiExpanded: {
        backgroundColor: 'rgba(16,185,129,0.06)',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(16,185,129,0.25)',
        marginTop: 10,
        overflow: 'hidden',
    },
    msiFieldRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    msiFieldRowBorder: { borderTopWidth: 1, borderTopColor: 'rgba(16,185,129,0.15)' },
    msiFieldLabel: { color: '#6B7280', fontSize: 13, fontWeight: '600' },
    msiFieldInput: { color: '#10B981', fontWeight: '800', fontSize: 24, paddingVertical: 0, minWidth: 30, textAlign: 'right' },
    msiFieldUnit: { color: '#6B7280', fontSize: 13, fontWeight: '500' },

    saveBtn: {
        marginTop: 0,
        backgroundColor: '#FFFFFF',
        borderRadius: 28,
        paddingVertical: 20,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#FFFFFF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.08,
        shadowRadius: 20,
    },
    saveBtnDisabled: {
        backgroundColor: '#27272A',
        shadowOpacity: 0,
        opacity: 1,
    },
    saveBtnText: {
        color: '#000000',
        fontWeight: '900',
        fontSize: 16,
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
});