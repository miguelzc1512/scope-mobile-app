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
    groupName: string;
    members: { id: string; name: string; initials: string }[];
    expenseToEdit?: any;
    onSave?: (data: any) => void;
}

type SplitMethod = 'Iguales' | 'Exactas' | 'Porcentajes';

export function AddExpenseModal({ isOpen, onClose, members, expenseToEdit, onSave }: AddExpenseModalProps) {
    const [title, setTitle] = React.useState('');
    const [amount, setAmount] = React.useState('');
    const [splitMethod, setSplitMethod] = React.useState<SplitMethod>('Iguales');
    const [paidById, setPaidById] = React.useState(members[0]?.id ?? '');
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
                // En un caso real buscaríamos el ID por el nombre o tendríamos el ID en el objeto
                setPaidById(expenseToEdit.paidBy === 'admin' ? '2' : '1');
                setIsMSI(expenseToEdit.duration && expenseToEdit.duration !== 'PAGO ÚNICO');
                setTotalMonths(expenseToEdit.duration ? expenseToEdit.duration.split(' ')[0] : '');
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
                setPaidById(members[0]?.id ?? '');
                setShowPayerPicker(false);
                setIsMSI(false);
                setTotalMonths('');
                setPaymentDay('');
                setExpenseDate(new Date().toISOString().split('T')[0]);
                setShowCalendar(false);
                setParticipants(members.map(m => ({ id: m.id, name: m.name, initials: m.initials, included: true, exactAmount: '', percentage: '' })));
            }
        }
    }, [isOpen, members, expenseToEdit]);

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
            <View style={s.inputRow}>
                <View style={s.iconBox}>
                    <FileText color="#71717A" size={18} />
                </View>
                <TextInput
                    style={s.inputText}
                    placeholder="Introduce una descripción"
                    placeholderTextColor="#3F3F46"
                    value={title}
                    onChangeText={setTitle}
                    returnKeyType="next"
                />
            </View>

            {/* AMOUNT */}
            <View style={[s.inputRow, { marginBottom: 28 }]}>
                <View style={[s.iconBox, { backgroundColor: 'white' }]}>
                    <DollarSign color="#0A0A0A" size={18} />
                </View>
                <TextInput
                    style={[s.inputText, s.amountText]}
                    placeholder="0.00"
                    placeholderTextColor="#27272A"
                    keyboardType="decimal-pad"
                    value={amount}
                    onChangeText={setAmount}
                />
            </View>

            {/* DIVIDER */}
            <View style={s.divider} />

            {/* DATE */}
            <Pressable
                onPress={() => setShowCalendar(!showCalendar)}
                style={({ pressed }) => [s.dateRow, pressed && { opacity: 0.7 }]}
            >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <CalendarDays color="#52525B" size={13} />
                    <Text style={s.dateText}>  El día  </Text>
                    <Text style={s.dateValue}>{formattedExpenseDate}</Text>
                </View>
            </Pressable>

            {/* INLINE CALENDAR PICKER */}
            {showCalendar && (
                <View style={s.calendarWrapper}>
                    <Calendar
                        current={expenseDate}
                        onDayPress={(day: any) => {
                            setExpenseDate(day.dateString);
                            setShowCalendar(false);
                        }}
                        markedDates={{
                            [expenseDate]: { selected: true, selectedColor: '#FFFFFF', selectedTextColor: '#000000' }
                        }}
                        theme={{
                            backgroundColor: '#1A1A1A',
                            calendarBackground: '#1A1A1A',
                            textSectionTitleColor: '#71717A',
                            selectedDayBackgroundColor: '#FFFFFF',
                            selectedDayTextColor: '#000000',
                            todayTextColor: '#FFFFFF',
                            dayTextColor: '#E0E0E0',
                            textDisabledColor: '#3F3F46',
                            arrowColor: '#FFFFFF',
                            monthTextColor: '#FFFFFF',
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
                    style={({ pressed }) => [s.sentenceBtn, pressed && { opacity: 0.7 }]}
                >
                    <Text style={s.sentenceBtnText}>{payer?.name === 'Tú' ? 'ti' : payer?.name}</Text>
                </Pressable>
                <Text style={s.sentenceText}> entre </Text>
                <Pressable
                    onPress={() => { setShowMemberPicker(v => !v); setShowPayerPicker(false); }}
                    style={({ pressed }) => [s.sentenceBtn, pressed && { opacity: 0.7 }]}
                >
                    <Text style={s.sentenceBtnText}>{allIncluded ? 'todos' : `${includedCount} personas`}</Text>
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
                        {members.map(m => (
                            <TouchableOpacity
                                key={m.id}
                                onPress={() => { setPaidById(m.id); setShowPayerPicker(false); }}
                                activeOpacity={0.7}
                                style={[
                                    s.memberChip,
                                    paidById === m.id && s.memberChipOn,
                                ]}
                            >
                                <Text style={[s.memberChipText, paidById === m.id && s.memberChipTextOn]}>
                                    {m.name === 'Tú' ? 'Tú' : m.name}
                                </Text>
                            </TouchableOpacity>
                        ))}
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
                    {participants.map(p => (
                        <TouchableOpacity
                            key={p.id}
                            onPress={() => toggle(p.id)}
                            activeOpacity={0.7}
                            style={[
                                s.memberChip,
                                p.included && s.memberChipOn,
                            ]}
                        >
                            <Text style={[s.memberChipText, p.included && s.memberChipTextOn]}>
                                {p.name}
                            </Text>
                        </TouchableOpacity>
                    ))}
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
                        <Text style={[s.tabText, splitMethod === m && s.tabTextActive]}>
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
                <View key={p.id} style={s.partRow}>
                    <Pressable
                        onPress={() => toggle(p.id)}
                        style={({ pressed }) => [s.checkbox, p.included ? s.checkboxOn : s.checkboxOff, pressed && { opacity: 0.8 }]}
                    >
                        {p.included && <Check color="black" size={13} />}
                    </Pressable>

                    <View style={s.partAvatar}>
                        <Text style={[s.partInitial, !p.included && { color: '#3F3F46' }]}>{p.initials}</Text>
                    </View>

                    <Text style={[s.partName, !p.included && s.partNameOff]}>{p.name}</Text>

                    <View style={s.partRight}>
                        {splitMethod === 'Exactas' && p.included && (
                            <TextInput
                                style={s.partInput}
                                placeholder="0.00"
                                placeholderTextColor="#3F3F46"
                                keyboardType="decimal-pad"
                                value={p.exactAmount}
                                onChangeText={v => changeField(p.id, 'exactAmount', v)}
                            />
                        )}
                        {splitMethod === 'Porcentajes' && p.included && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 10 }}>
                                <TextInput
                                    style={[s.partInput, { color: '#60A5FA', width: 40 }]}
                                    placeholder="0"
                                    placeholderTextColor="#3F3F46"
                                    keyboardType="numeric"
                                    value={p.percentage}
                                    onChangeText={v => changeField(p.id, 'percentage', v)}
                                />
                                <Text style={{ color: '#71717A', fontWeight: '700', fontSize: 12 }}>%</Text>
                            </View>
                        )}
                        <Text style={[s.partAmount, !p.included && { color: '#27272A' }]}>
                            {formatCurrency(calculatedSplits[p.id] ?? 0)}
                        </Text>
                    </View>
                </View>
            ))}

            <View style={{ height: 40 }} />

            {/* MSI */}
            <Pressable onPress={() => setIsMSI(v => !v)} style={({ pressed }) => [{ marginTop: 0 }, pressed && { opacity: 0.9 }]}>
                <View style={[s.msiCard, { backgroundColor: '#121212', borderWidth: 1, borderColor: '#27272A' }]}>
                    <View style={s.msiRow}>
                        <View style={[s.msiIcon, isMSI && s.msiIconOn]}>
                            <Percent color={isMSI ? '#000' : '#52525B'} size={16} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.msiTitle}>Pagar a meses (MSI)</Text>
                            <Text style={s.msiSub}>Divide el pago en plan de mensualidades</Text>
                        </View>
                        <Switch
                            value={isMSI}
                            onValueChange={setIsMSI}
                            trackColor={{ false: '#27272A', true: '#10B981' }}
                            thumbColor="white"
                        />
                    </View>
                </View>
            </Pressable>

            {isMSI && (
                <View style={s.msiExpanded}>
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
                                placeholderTextColor="#3F3F46"
                            />
                            <Text style={s.msiFieldUnit}>meses</Text>
                        </View>
                    </Pressable>
                    <Pressable onPress={() => dayRef.current?.focus()} style={[s.msiFieldRow, s.msiFieldRowBorder]}>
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
                                placeholderTextColor="#3F3F46"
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
                            onSave?.({
                                id: expenseToEdit?.id || String(Date.now()),
                                name: title,
                                totalPaid: parsedTotal,
                                paidBy: members.find(m => m.id === paidById)?.name || 'Tú',
                                duration: isMSI ? `${totalMonths} MESES` : 'PAGO ÚNICO',
                                type: expenseToEdit?.type || 'paid',
                                userAmount: expenseToEdit?.userAmount || 0
                            });
                            onClose();
                        }
                    }}
                    disabled={!canSave}
                    style={[s.saveBtn, !canSave && s.saveBtnDisabled]}
                >
                    <Text style={[s.saveBtnText, !canSave && { color: '#6B7280' }]}>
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