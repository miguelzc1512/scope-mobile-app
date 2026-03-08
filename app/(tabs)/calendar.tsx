import * as React from 'react';
import { useState } from 'react';
import { View, Text, ScrollView, Platform, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CommitmentItem } from '../../components/commitments/CommitmentItem';
import { CommitmentDetailModal } from '../../components/commitments/CommitmentDetailModal';
import { Card, CardContent } from '../../components/ui/Card';
import { Plus, Eye, EyeOff, AlertCircle, CheckCircle2, TrendingDown, TrendingUp } from 'lucide-react-native';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { useTheme } from '../../context/ThemeContext';
import type { Commitment } from '../../types';
import { LiquidGlass } from '../../components/ui/LiquidGlass';

// Configuración de idioma para el calendario
LocaleConfig.locales['es'] = {
    monthNames: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    monthNamesShort: ['Ene.', 'Feb.', 'Mar', 'Abr', 'May', 'Jun', 'Jul.', 'Ago', 'Sept.', 'Oct.', 'Nov.', 'Dic.'],
    dayNames: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
    dayNamesShort: ['Dom.', 'Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.'],
    today: 'Hoy'
};
LocaleConfig.defaultLocale = 'es';

// Datos de prueba
const DUMMY_INCOMES = [
    { id: 'i1', name: 'Quincena', amount: 25000, date: '2024-03-15', frequency: 'semimonthly' },
    { id: 'i2', name: 'Quincena', amount: 25000, date: '2024-03-30', frequency: 'semimonthly' }
];

const DUMMY_EVENTS = [
    { id: 'e1', name: 'MacBook Pro M3', type: 'debt', monthlyAmount: 4500, date: '2024-03-05' },
    { id: 'e2', name: 'Amex Platinum', type: 'debt', monthlyAmount: 12000, date: '2024-03-12' },
    { id: 'e3', name: 'Netflix Premium', type: 'subscription', monthlyAmount: 299, date: '2024-03-15' },
];

export default function CalendarScreen() {
    const { isGhostMode, toggleGhostMode } = useAppStore();
    const insets = useSafeAreaInsets();
    const { colors, isDark } = useTheme();
    const today = format(new Date(), 'yyyy-MM-dd');
    const [selectedDate, setSelectedDate] = useState(today);
    const [selectedCommitment, setSelectedCommitment] = useState<Commitment | null>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);

    const handleItemClick = (item: any) => {
        // En un caso real buscaríamos el compromiso completo por ID
        setSelectedCommitment({
            ...item,
            startDate: new Date(),
            monthlyAmount: item.monthlyAmount || item.amount,
            active: true
        } as any);
        setShowDetailModal(true);
    };

    // Obtener transacciones del día
    const dayIncomes = DUMMY_INCOMES.filter(inc => inc.date === selectedDate);
    const dayDebts = DUMMY_EVENTS.filter(evt => evt.date === selectedDate);

    // Balance local dummy
    const dailyBalance = dayIncomes.reduce((acc, i) => acc + i.amount, 0) - dayDebts.reduce((acc, d) => acc + d.monthlyAmount, 0);
    const accumulatedBalance = 15000;

    const markedDates: any = {
        [selectedDate]: {
            selected: true,
            selectedColor: colors.textPrimary,
            selectedTextColor: colors.background,
            customStyles: {
                text: { fontWeight: '900' }
            }
        },
    };

    // Estilo para Hoy (más negritas, subrayado con padding)
    const todayStyle = {
        fontWeight: '900',
        color: today === selectedDate ? colors.background : colors.textPrimary,
        borderBottomWidth: 3,
        borderBottomColor: today === selectedDate ? colors.background : colors.textPrimary,
        paddingBottom: 2,
    };

    // Aplicar estilo de hoy
    if (markedDates[today]) {
        markedDates[today].customStyles.text = todayStyle;
    } else {
        markedDates[today] = {
            customStyles: {
                text: todayStyle
            }
        };
    }
    const MOCK_HEAT_MAP: Record<string, 'high-expense' | 'income'> = {
        '2024-03-05': 'high-expense',
        '2024-03-12': 'high-expense',
        '2024-03-15': 'income',
        '2024-03-30': 'income',
    };

    Object.keys(MOCK_HEAT_MAP).forEach(date => {
        if (!markedDates[date]) markedDates[date] = {};
        if (!markedDates[date].customStyles) markedDates[date].customStyles = {};
        const type = MOCK_HEAT_MAP[date];
        markedDates[date].customStyles = {
            ...markedDates[date].customStyles,
            container: {
                backgroundColor: type === 'income' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)',
                borderRadius: 8,
            },
            text: {
                ...(markedDates[date].customStyles?.text || {}),
                color: type === 'income' ? '#34d399' : '#fb7185',
                fontWeight: '900',
            }
        };
    });

    DUMMY_EVENTS.forEach(evt => {
        if (!markedDates[evt.date]) markedDates[evt.date] = { dots: [] };
        if (!markedDates[evt.date].dots) markedDates[evt.date].dots = [];
        markedDates[evt.date].dots.push({ key: `debt-${evt.id}`, color: '#f43f5e' });
        markedDates[evt.date].marked = true;
    });

    DUMMY_INCOMES.forEach(inc => {
        if (!markedDates[inc.date]) markedDates[inc.date] = { dots: [] };
        if (!markedDates[inc.date].dots) markedDates[inc.date].dots = [];
        markedDates[inc.date].dots.push({ key: `income-${inc.id}`, color: '#10b981' });
        markedDates[inc.date].marked = true;
    });

    return (
        <View style={{ backgroundColor: colors.background }} className="flex-1">
            {/* Standard LiquidGlass Header */}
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
                    <Text style={{ color: colors.textPrimary }} className="text-2xl font-extrabold tracking-tight">Calendario</Text>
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
            >
                <Card className="bg-surface border-0 mb-6 overflow-hidden shadow-2xl">
                    <Calendar
                        theme={{
                            backgroundColor: 'transparent',
                            calendarBackground: 'transparent',
                            textSectionTitleColor: colors.textSecondary,
                            selectedDayBackgroundColor: colors.textPrimary,
                            selectedDayTextColor: colors.background,
                            dayTextColor: colors.textPrimary,
                            textDisabledColor: colors.textMuted,
                            dotColor: colors.textPrimary,
                            monthTextColor: colors.textPrimary,
                            textMonthFontWeight: 'bold',
                            textMonthFontSize: 18,
                            arrowColor: colors.textSecondary,
                        }}
                        onDayPress={day => setSelectedDate(day.dateString)}
                        markedDates={markedDates}
                        markingType={'custom'}
                    />
                </Card>

                {/* Day Summary */}
                <View className="mb-6">
                    <Text style={{ color: isDark ? '#FFFFFF' : colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest mb-4">
                        {format(new Date(selectedDate), "EEEE d 'de' MMMM", { locale: es })}
                    </Text>

                    <View className="flex-row gap-4 mb-4">
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="flex-1 p-4 rounded-2xl border">
                            <Text style={{ color: isDark ? '#FFFFFF' : colors.textSecondary }} className="text-[8px] font-bold uppercase mb-1">Carga del Día</Text>
                            <Text style={{ color: dailyBalance > 0 ? '#10B981' : dailyBalance < 0 ? '#F43F5E' : colors.textPrimary }} className="text-xl font-bold">
                                {isGhostMode ? '••••' : formatCurrency(dailyBalance)}
                            </Text>
                        </View>
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="flex-1 p-4 rounded-2xl border">
                            <Text style={{ color: isDark ? '#FFFFFF' : colors.textSecondary }} className="text-[8px] font-bold uppercase mb-1">Proyección</Text>
                            <Text style={{ color: colors.textPrimary }} className="text-xl font-bold">
                                {isGhostMode ? '••••' : formatCurrency(accumulatedBalance + dailyBalance)}
                            </Text>
                        </View>
                    </View>

                    {/* Events List */}
                    <View className="gap-3">
                        {[...dayIncomes, ...dayDebts].map((item: any) => (
                            <CommitmentItem
                                key={item.id}
                                commitment={{
                                    ...item,
                                    monthlyAmount: item.amount || item.monthlyAmount,
                                    active: true,
                                    startDate: new Date()
                                } as any}
                                onClick={() => handleItemClick(item)}
                            />
                        ))}
                    </View>

                    {[...dayIncomes, ...dayDebts].length === 0 && (
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderStyle: 'dashed' }} className="py-10 rounded-2xl items-center border">
                            <Text style={{ color: isDark ? '#FFFFFF' : colors.textSecondary }} className="font-medium">No hay eventos para este día</Text>
                        </View>
                    )}
                </View>
            </ScrollView>

            <CommitmentDetailModal
                isOpen={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                commitment={selectedCommitment}
                onEdit={() => console.log('Edit', selectedCommitment?.name)}
                onDelete={() => console.log('Delete', selectedCommitment?.id)}
            />
        </View>
    );
}
