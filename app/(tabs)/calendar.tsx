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
import { useColorScheme } from 'nativewind';
import { Colors } from '../../utils/theme';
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
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';
    const theme = isDark ? Colors.dark : Colors.light;
    const today = new Date().toISOString().split('T')[0];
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
        [selectedDate]: { selected: true, selectedColor: '#E0E0E0', selectedTextColor: '#000' }
    };

    const MOCK_HEAT_MAP: Record<string, 'high-expense' | 'income'> = {
        '2024-03-05': 'high-expense',
        '2024-03-12': 'high-expense',
        '2024-03-15': 'income',
        '2024-03-30': 'income',
    };

    Object.keys(MOCK_HEAT_MAP).forEach(date => {
        if (!markedDates[date]) markedDates[date] = {};
        const type = MOCK_HEAT_MAP[date];
        markedDates[date].customStyles = {
            container: {
                backgroundColor: type === 'income' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)',
                borderRadius: 8,
            },
            text: {
                color: type === 'income' ? '#34d399' : '#fb7185',
                fontWeight: 'bold',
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
        <View className="flex-1 bg-background">
            {/* Standard LiquidGlass Header */}
            <View
                style={{ paddingTop: Platform.OS === 'android' ? 32 : insets.top }}
                className="absolute top-0 left-0 right-0 z-10 flex-row items-center justify-between px-4 pb-4"
            >
                <LiquidGlass
                    intensity={100}
                    tint={"systemThinMaterialDark"}
                    borderRadius={32}
                    className="flex-row items-center justify-center px-10 h-[64px]"
                >
                    <Text className="text-2xl font-extrabold text-primary tracking-tight">Calendario</Text>
                </LiquidGlass>

                <LiquidGlass
                    intensity={100}
                    tint={"systemThinMaterialDark"}
                    borderRadius={32}
                    className="flex-row items-center justify-center rounded-full px-4 h-[64px]"
                >
                    <TouchableOpacity
                        className="w-10 h-10 rounded-full bg-surface items-center justify-center"
                        onPress={() => toggleGhostMode()}
                    >
                        {isGhostMode ? <EyeOff color={theme.textPrimary} size={20} /> : <Eye color={theme.textPrimary} size={20} />}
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
                            textSectionTitleColor: theme.textSecondary,
                            selectedDayBackgroundColor: theme.primary,
                            selectedDayTextColor: theme.background,
                            todayTextColor: theme.primary,
                            dayTextColor: theme.textPrimary,
                            textDisabledColor: theme.textMuted,
                            dotColor: theme.primary,
                            monthTextColor: theme.textPrimary,
                            textMonthFontWeight: 'bold',
                            textMonthFontSize: 18,
                            arrowColor: theme.textSecondary,
                        }}
                        onDayPress={day => setSelectedDate(day.dateString)}
                        markedDates={markedDates}
                        markingType={'custom'}
                    />
                </Card>

                {/* Day Summary */}
                <View className="mb-6">
                    <Text className="text-secondary text-[10px] font-bold uppercase tracking-widest mb-4">
                        {format(new Date(selectedDate), "EEEE d 'de' MMMM", { locale: es })}
                    </Text>

                    <View className="flex-row gap-4 mb-4">
                        <View className="flex-1 bg-surface p-4 rounded-2xl border border-border">
                            <Text className="text-secondary text-[8px] font-bold uppercase mb-1">Carga del Día</Text>
                            <Text className={`text-xl font-bold ${dailyBalance > 0 ? 'text-emerald-400' : dailyBalance < 0 ? 'text-rose-400' : 'text-secondary'}`}>
                                {isGhostMode ? '••••' : formatCurrency(dailyBalance)}
                            </Text>
                        </View>
                        <View className="flex-1 bg-surface p-4 rounded-2xl border border-border">
                            <Text className="text-secondary text-[8px] font-bold uppercase mb-1">Proyección</Text>
                            <Text className="text-xl font-bold text-primary">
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
                        <View className="bg-[#1A1A1A]/50 py-10 rounded-2xl items-center border border-dashed border-[#333333]">
                            <Text className="text-gray-600 font-medium">No hay eventos para este día</Text>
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
