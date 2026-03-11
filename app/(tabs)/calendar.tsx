import * as React from 'react';
import { useState, useMemo } from 'react';
import { View, Text, ScrollView, Platform, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { format, parseISO, getDate, differenceInDays, addMonths, endOfMonth, isAfter, isBefore, startOfMonth, isSameMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { CommitmentItem } from '../../components/commitments/CommitmentItem';
import { CommitmentDetailModal } from '../../components/commitments/CommitmentDetailModal';
import { PremiumFeatureModal } from '../../components/ui/PremiumFeatureModal';
import { Card } from '../../components/ui/Card';
import { Eye, EyeOff, Lock, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { useTheme } from '../../context/ThemeContext';
import { PLAN_LIMITS } from '../../utils/planLimits';
import type { Commitment } from '../../types';
import { LiquidGlass } from '../../components/ui/LiquidGlass';
import { getCommitmentsForDate, getMonthHeatmapData, getHeatmapColor, getProximityColor, getNextExpenseDate } from '../../utils/calendarHelpers';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../services/firebase/firebase';
import { ExpenseDetailModal } from '../../components/hub/ExpenseDetailModal';

// Configuración de idioma para el calendario
LocaleConfig.locales['es'] = {
    monthNames: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    monthNamesShort: ['Ene.', 'Feb.', 'Mar', 'Abr', 'May', 'Jun', 'Jul.', 'Ago', 'Sept.', 'Oct.', 'Nov.', 'Dic.'],
    dayNames: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
    dayNamesShort: ['Dom.', 'Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.'],
    today: 'Hoy'
};
LocaleConfig.defaultLocale = 'es';

export default function CalendarScreen() {
    const { isGhostMode, toggleGhostMode, commitments, cards, incomes, currentPlan, user } = useAppStore();
    const insets = useSafeAreaInsets();
    const { colors, isDark } = useTheme();

    const planLimit = PLAN_LIMITS[currentPlan]?.calendarMonths || 1;
    const maxDate = useMemo(() => {
        const d = endOfMonth(addMonths(new Date(), planLimit - 1));
        return format(d, 'yyyy-MM-dd');
    }, [planLimit]);

    const minDate = useMemo(() => {
        const d = startOfMonth(addMonths(new Date(), -(planLimit - 1)));
        return format(d, 'yyyy-MM-dd');
    }, [planLimit]);

    // We use a memoized today string to avoid unnecessary recalculations
    const todayStr = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);
    const [selectedDate, setSelectedDate] = useState(todayStr);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedCommitment, setSelectedCommitment] = useState<Commitment | null>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showPremiumModal, setShowPremiumModal] = useState(false);
    const [showExpenseModal, setShowExpenseModal] = useState(false);
    const [selectedHubExpense, setSelectedHubExpense] = useState<any>(null);
    const [selectedGroupId, setSelectedGroupId] = useState<string>('');
    const [expenseModalMembers, setExpenseModalMembers] = useState<{ id: string, name: string }[]>([]);

    const handleItemClick = async (item: Commitment) => {
        if (item.source === 'hub' && item.parentExpenseId && item.groupId) {
            try {
                const start = new Date(item.startDate);
                const now = new Date(selectedDate + 'T12:00:00'); // Usar la fecha seleccionada
                const diffMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
                const index = Math.max(0, diffMonths);

                const installmentId = `${item.parentExpenseId}_${index}`;
                const expenseRef = doc(db, 'shared_transactions', installmentId);
                const docSnap = await getDoc(expenseRef);

                if (docSnap.exists()) {
                    let membersData: { id: string, name: string }[] = [];
                    try {
                        const groupRef = doc(db, 'groups', item.groupId);
                        const groupSnap = await getDoc(groupRef);
                        if (groupSnap.exists()) {
                            membersData = groupSnap.data().membersDetail || [];
                        }
                    } catch (e) {
                        console.error("Error fetching group members:", e);
                    }

                    setSelectedHubExpense(docSnap.data());
                    setSelectedGroupId(item.groupId);
                    setExpenseModalMembers(membersData);
                    setShowExpenseModal(true);
                } else {
                    setSelectedCommitment(item);
                    setShowDetailModal(true);
                }
            } catch (error) {
                console.error("Error fetching hub expense:", error);
                setSelectedCommitment(item);
                setShowDetailModal(true);
            }
        } else {
            setSelectedCommitment(item);
            setShowDetailModal(true);
        }
    };

    // Calculate heatmap data for the current visible month
    const heatmapData = useMemo(() => {
        return getMonthHeatmapData(
            currentMonth.getFullYear(),
            currentMonth.getMonth(),
            commitments
        );
    }, [currentMonth, commitments]);

    // Build marked dates for the calendar
    const markedDates = useMemo(() => {
        const marked: any = {};
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const expenseDays = Object.keys(heatmapData).sort();

        // 1. Heatmap with Proximity Gradient
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const expense = heatmapData[dateStr] || 0;

            let bgColor = 'rgba(34, 197, 94, 0.15)'; // Default green
            let textColor = colors.textPrimary;

            if (expense > 0) {
                // RED Heatmap for ACTUAL expense days
                bgColor = getHeatmapColor(expense);
                textColor = expense >= 1000 ? colors.background : colors.textPrimary;
            } else {
                // Determine proximity (including next months)
                const nextExpenseDate = getNextExpenseDate(parseISO(dateStr), commitments);
                if (nextExpenseDate) {
                    const diff = differenceInDays(nextExpenseDate, parseISO(dateStr));
                    bgColor = getProximityColor(diff, 7);
                }
            }

            // Find dots for this day
            const dayDots: string[] = [];
            cards.forEach(card => {
                const cutoff = card.cutoffDay ? Math.min(card.cutoffDay, daysInMonth) : undefined;
                const payment = card.paymentDueDay ? Math.min(card.paymentDueDay, daysInMonth) : undefined;

                if (cutoff === day) {
                    dayDots.push('#10B981'); // Green Cutoff
                }
                if (payment === day) {
                    dayDots.push('#F59E0B'); // Amber Due
                }
            });

            marked[dateStr] = {
                customData: {
                    backgroundColor: bgColor,
                    textColor: textColor,
                    isToday: dateStr === todayStr,
                    isSelected: dateStr === selectedDate,
                    dots: dayDots.length > 0 ? dayDots : undefined
                }
            };
        }

        return marked;
    }, [heatmapData, selectedDate, todayStr, colors, currentMonth, cards, commitments]);

    // Get items for selected day
    const dayDebts = useMemo(() => {
        return getCommitmentsForDate(parseISO(selectedDate + 'T12:00:00'), commitments);
    }, [selectedDate, commitments]);

    // Card Cycle Events
    const cardEvents = useMemo(() => {
        const d = getDate(parseISO(selectedDate + 'T12:00:00'));
        const events: any[] = [];
        cards.forEach(card => {
            if (card.cutoffDay === d) events.push({ type: 'corte', card: card.alias });
            if (card.paymentDueDay === d) events.push({ type: 'pago', card: card.alias });
        });
        return events;
    }, [selectedDate, cards]);

    const dailyBalance = useMemo(() => {
        return -dayDebts.reduce((sum, c) => sum + c.monthlyAmount, 0);
    }, [dayDebts]);

    const monthlyImpact = useMemo(() => {
        return -Object.values(heatmapData).reduce((sum, val) => sum + val, 0);
    }, [heatmapData]);

    return (
        <View style={{ backgroundColor: colors.background }} className="flex-1">
            <View
                style={{ paddingTop: Platform.OS === 'android' ? 32 : insets.top }}
                className="absolute top-0 left-0 right-0 z-10 flex-row items-center justify-between px-4 pb-4"
            >
                <LiquidGlass
                    intensity={100}
                    tint={isDark ? "systemThinMaterialDark" : "light"}
                    borderRadius={32}
                    className="flex-row items-center px-8 h-[64px]"
                >
                    <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="text-2xl font-extrabold tracking-tight">Calendario</Text>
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
                </LiquidGlass>
            </View>

            <ScrollView
                className="flex-1 px-4"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingTop: insets.top + 100, paddingBottom: 100 }}
                scrollEventThrottle={16}
                decelerationRate="fast"
            >
                <Card className="bg-surface border-0 mb-6 overflow-hidden shadow-2xl">
                    <Calendar
                        theme={{
                            backgroundColor: 'transparent',
                            calendarBackground: 'transparent',
                            textSectionTitleColor: isDark ? colors.textSecondary : '#000000',
                            monthTextColor: isDark ? colors.textPrimary : '#000000',
                            textMonthFontWeight: 'bold',
                            textMonthFontSize: 18,
                            arrowColor: isDark ? colors.textSecondary : '#000000',
                            dayTextColor: isDark ? '#FFFFFF' : '#000000',
                            textDisabledColor: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)',
                        }}
                        renderHeader={(date) => {
                            const monthYear = format(date, 'MMMM yyyy', { locale: es });
                            const isCurrentActualMonth = isSameMonth(date, new Date());

                            return (
                                <View style={{
                                    backgroundColor: isCurrentActualMonth
                                        ? (isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.1)')
                                        : 'transparent',
                                    paddingHorizontal: 16,
                                    paddingVertical: 6,
                                    borderRadius: 20,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    marginTop: 5
                                }}>
                                    <Text style={{
                                        color: isDark ? colors.textPrimary : '#000000',
                                        fontSize: 18,
                                        fontWeight: 'bold',
                                        textTransform: 'capitalize'
                                    }}>
                                        {monthYear}
                                    </Text>
                                </View>
                            );
                        }}
                        renderArrow={(direction) => {
                            if (direction === 'right') {
                                const nextMonth = addMonths(currentMonth, 1);
                                const isAtLimit = isAfter(startOfMonth(nextMonth), parseISO(maxDate));
                                if (isAtLimit && currentPlan === 'Elite') {
                                    return <View style={{ width: 24 }} />;
                                }
                                return <ChevronRight color={isDark ? colors.textSecondary : '#000000'} size={24} />;
                            } else {
                                const prevMonth = addMonths(currentMonth, -1);
                                const isAtLimit = isBefore(startOfMonth(prevMonth), startOfMonth(parseISO(minDate)));
                                if (isAtLimit && currentPlan === 'Elite') {
                                    return <View style={{ width: 24 }} />;
                                }
                                return <ChevronLeft color={isDark ? colors.textSecondary : '#000000'} size={24} />;
                            }
                        }}
                        onDayPress={day => {
                            // Enforce date limit for clicks too
                            const isAfterMax = isAfter(parseISO(day.dateString), parseISO(maxDate));
                            const isBeforeMin = isBefore(parseISO(day.dateString), startOfMonth(parseISO(minDate)));

                            if (isAfterMax || isBeforeMin) {
                                if (currentPlan !== 'Elite') {
                                    setShowPremiumModal(true);
                                }
                                return;
                            }
                            setSelectedDate(day.dateString);
                        }}
                        onMonthChange={month => setCurrentMonth(new Date(month.year, month.month - 1, 1))}
                        markedDates={markedDates}
                        dayComponent={({ date, state, marking }: any) => {
                            const data = marking?.customData || {};
                            const isSelected = data.isSelected;
                            const isToday = data.isToday;
                            const isDisabled = state === 'disabled';

                            return (
                                <TouchableOpacity
                                    onPress={() => {
                                        const isAfterMax = isAfter(parseISO(date.dateString), parseISO(maxDate));
                                        const isBeforeMin = isBefore(parseISO(date.dateString), startOfMonth(parseISO(minDate)));
                                        if (isAfterMax || isBeforeMin) {
                                            if (currentPlan !== 'Elite') setShowPremiumModal(true);
                                            return;
                                        }
                                        setSelectedDate(date.dateString);
                                    }}
                                    style={{
                                        backgroundColor: data.backgroundColor || 'transparent',
                                        borderRadius: 8,
                                        width: 36,
                                        height: 36,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        opacity: isDisabled ? 0.3 : 1,
                                        borderWidth: isSelected ? 2 : 0,
                                        borderColor: colors.textPrimary,
                                    }}
                                >
                                    <Text
                                        style={{
                                            color: isDark ? '#FFFFFF' : '#000000',
                                            fontSize: isToday ? 10 : 14,
                                            fontWeight: (isSelected || isToday) ? 'bold' : 'normal',
                                            textDecorationLine: 'none',
                                            zIndex: 5
                                        }}
                                    >
                                        {isToday ? 'HOY' : date.day}
                                    </Text>

                                    {/* Dots Container with extra high zIndex */}
                                    <View style={{
                                        flexDirection: 'row',
                                        position: 'absolute',
                                        bottom: 3,
                                        zIndex: 20,
                                        elevation: 5
                                    }}>
                                        {data.dots?.map((dotColor: string, i: number) => (
                                            <View
                                                key={i}
                                                style={{
                                                    width: 6,
                                                    height: 6,
                                                    borderRadius: 3,
                                                    backgroundColor: dotColor,
                                                    marginHorizontal: 1,
                                                    borderWidth: 1,
                                                    borderColor: '#FFFFFF',
                                                    shadowColor: '#000000',
                                                    shadowOffset: { width: 0, height: 1 },
                                                    shadowOpacity: 0.2,
                                                    shadowRadius: 1,
                                                    elevation: 2
                                                }}
                                            />
                                        ))}
                                    </View>
                                </TouchableOpacity>
                            );
                        }}
                        minDate={minDate}
                        maxDate={maxDate}
                        enableSwipeMonths={true}
                        onPressArrowRight={(addMonth) => {
                            const nextMonth = addMonths(currentMonth, 1);
                            if (isAfter(startOfMonth(nextMonth), parseISO(maxDate))) {
                                if (currentPlan !== 'Elite') {
                                    setShowPremiumModal(true);
                                }
                            } else {
                                addMonth();
                            }
                        }}
                        onPressArrowLeft={(subMonth) => {
                            const prevMonth = addMonths(currentMonth, -1);
                            if (isBefore(startOfMonth(prevMonth), startOfMonth(parseISO(minDate)))) {
                                if (currentPlan !== 'Elite') {
                                    setShowPremiumModal(true);
                                }
                            } else {
                                subMonth();
                            }
                        }}
                    />
                </Card>

                <View className="mb-6">
                    <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="text-[10px] font-bold uppercase tracking-[2px] mb-4">
                        {format(parseISO(selectedDate + 'T12:00:00'), "EEEE d 'de' MMMM", { locale: es })}
                    </Text>

                    {cardEvents.length > 0 && (
                        <View className="flex-row flex-wrap gap-2 mb-4">
                            {cardEvents.map((ev, i) => (
                                <View key={i} style={{ backgroundColor: ev.type === 'corte' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', borderColor: ev.type === 'corte' ? '#10B981' : '#F59E0B' }} className="px-3 py-1 rounded-full border">
                                    <Text style={{ color: ev.type === 'corte' ? '#10B981' : '#F59E0B' }} className="text-[8px] font-bold uppercase">
                                        {ev.type === 'corte' ? 'Fecha de Corte' : 'Fecha de Pago'} - {ev.card}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    )}

                    <View className="flex-row gap-4 mb-4">
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="flex-1 p-4 rounded-2xl border">
                            <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="text-[8px] font-bold uppercase mb-1">Carga del Día</Text>
                            <Text style={{ color: dailyBalance > 0 ? '#10B981' : dailyBalance < 0 ? '#F43F5E' : (isDark ? colors.textPrimary : '#000000') }} className="text-xl font-bold">
                                {isGhostMode ? '••••' : formatCurrency(dailyBalance)}
                            </Text>
                        </View>
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="flex-1 p-4 rounded-2xl border">
                            <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="text-[8px] font-bold uppercase mb-1">Carga del Mes</Text>
                            <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="text-xl font-bold">
                                {isGhostMode ? '••••' : formatCurrency(monthlyImpact)}
                            </Text>
                        </View>
                    </View>

                    <View className="gap-3">
                        {dayDebts.map((item: any) => (
                            <CommitmentItem
                                key={`${item.id}-${selectedDate}`}
                                commitment={item}
                                card={cards.find(c => c.id === item.cardId)}
                                onClick={() => handleItemClick(item)}
                                referenceDate={selectedDate}
                            />
                        ))}
                        <PremiumFeatureModal
                            isOpen={showPremiumModal}
                            onClose={() => setShowPremiumModal(false)}
                            featureName="Calendario Proyectado"
                            message={`Tu plan actual (${currentPlan}) permite ver hasta ${planLimit} mes(es) de proyección. Actualiza tu plan para ver el impacto financiero a largo plazo.`}
                        />
                    </View>

                    {dayDebts.length === 0 && cardEvents.length === 0 && (
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderStyle: 'solid' }} className="py-10 rounded-2xl items-center border">
                            <Text style={{ color: isDark ? colors.textPrimary : '#000000' }} className="font-bold uppercase text-[10px] tracking-widest">No hay eventos para este día</Text>
                        </View>
                    )}
                </View>
            </ScrollView>

            <CommitmentDetailModal
                isOpen={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                commitment={selectedCommitment}
                card={cards.find(c => c.id === selectedCommitment?.cardId)}
                onEdit={() => setShowDetailModal(false)}
                onDelete={() => setShowDetailModal(false)}
                referenceDate={selectedDate}
            />

            <ExpenseDetailModal
                isOpen={showExpenseModal}
                onClose={() => setShowExpenseModal(false)}
                expense={selectedHubExpense}
                currentUserId={user?.uid}
                groupId={selectedGroupId}
                members={expenseModalMembers}
                onUpdateExpense={setSelectedHubExpense}
            />
        </View>
    );
}
