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

// Mocks removed

export default function CalendarScreen() {
    const { isGhostMode, toggleGhostMode, commitments, incomes, cards } = useAppStore();
    const insets = useSafeAreaInsets();
    const { colors, isDark } = useTheme();
    const today = format(new Date(), 'yyyy-MM-dd');
    const [selectedDate, setSelectedDate] = useState(today);
    const [selectedCommitment, setSelectedCommitment] = useState<Commitment | null>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);

    const handleItemClick = (item: Commitment) => {
        setSelectedCommitment(item);
        setShowDetailModal(true);
    };

    // Calculate events for the marked dates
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

    // Process commitments into calendar events
    const commitmentEvents = commitments.map(c => ({
        ...c,
        date: format(new Date(c.startDate), 'yyyy-MM-dd')
    }));

    // For simplicity, we'll just mark the start date of commitments. 
    // A more advanced calendar would project weekly/monthly payments.
    commitmentEvents.forEach(evt => {
        if (!markedDates[evt.date]) markedDates[evt.date] = { dots: [] };
        if (!markedDates[evt.date].dots) markedDates[evt.date].dots = [];
        markedDates[evt.date].dots.push({ key: `debt-${evt.id}`, color: evt.type === 'subscription' ? '#3B82F6' : '#f43f5e' });
        markedDates[evt.date].marked = true;
    });

    // Obtener transacciones del día seleccionado
    const dayDebts = commitmentEvents.filter(evt => evt.date === selectedDate);

    // Balance local based on selected day
    const dailyBalance = - dayDebts.reduce((acc, d) => acc + d.monthlyAmount, 0);
    const accumulatedBalance = 0; // Placeholder for real balance calculation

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
    // Heatmap and Dot logic removed for simplification in this step, focusing on real data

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
                    <Text style={{ color: colors.textPrimary }} className="text-[10px] font-bold uppercase tracking-[2px] mb-4">
                        {format(new Date(selectedDate), "EEEE d 'de' MMMM", { locale: es })}
                    </Text>

                    <View className="flex-row gap-4 mb-4">
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="flex-1 p-4 rounded-2xl border">
                            <Text style={{ color: colors.textPrimary }} className="text-[8px] font-bold uppercase mb-1">Carga del Día</Text>
                            <Text style={{ color: dailyBalance > 0 ? '#10B981' : dailyBalance < 0 ? '#F43F5E' : colors.textPrimary }} className="text-xl font-bold">
                                {isGhostMode ? '••••' : formatCurrency(dailyBalance)}
                            </Text>
                        </View>
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="flex-1 p-4 rounded-2xl border">
                            <Text style={{ color: colors.textPrimary }} className="text-[8px] font-bold uppercase mb-1">Proyección</Text>
                            <Text style={{ color: colors.textPrimary }} className="text-xl font-bold">
                                {isGhostMode ? '••••' : formatCurrency(accumulatedBalance + dailyBalance)}
                            </Text>
                        </View>
                    </View>

                    {/* Events List */}
                    <View className="gap-3">
                        {dayDebts.map((item: any) => (
                            <CommitmentItem
                                key={item.id}
                                commitment={item}
                                card={cards.find(c => c.id === item.cardId)}
                                onClick={() => handleItemClick(item)}
                            />
                        ))}
                    </View>

                    {dayDebts.length === 0 && (
                        <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderStyle: 'solid' }} className="py-10 rounded-2xl items-center border">
                            <Text style={{ color: colors.textPrimary }} className="font-bold uppercase text-[10px] tracking-widest">No hay eventos para este día</Text>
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
            />
        </View>
    );
}
