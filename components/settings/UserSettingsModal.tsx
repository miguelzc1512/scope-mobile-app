import * as React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal as RNModal, TouchableWithoutFeedback, Platform, Animated, Switch, Linking, Alert, Share } from 'react-native';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { SecuritySettingsModal } from './SecuritySettingsModal';
import {
    User,
    Shield,
    Bell,
    Globe,
    DollarSign,
    LogOut,
    ChevronRight,
    CreditCard,
    UserCircle,
    Sun,
    Moon,
    Smartphone,
    Lock,
    Download,
    Trash2,
    HelpCircle,
    MessageSquare,
    Star,
    Info,
    Share2,
    AlertTriangle,
    Plus,
    Crown, // Added Crown icon
} from 'lucide-react-native';

import { useAppStore, getTotalIncome } from '../../store/appStore';
import { GuidePulse } from '../ui/GuidePulse';
import { useTheme, ThemePreference } from '../../context/ThemeContext';
import { auth } from '../../services/firebase/firebase';
import { signOut } from 'firebase/auth';

import { IncomeManagerModal } from './IncomeManagerModal';
import { DeleteAccountModal } from './DeleteAccountModal';
import { formatCurrency } from '../../utils/currency';
import { exportDataToExcel } from '../../utils/exportUtils';
import * as Haptics from 'expo-haptics';
import { NotificationService } from '../../services/notifications/NotificationService';

interface UserSettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const THEME_OPTIONS: { key: ThemePreference; label: string; icon: typeof Sun }[] = [
    { key: 'light', label: 'Claro', icon: Sun },
    { key: 'dark', label: 'Oscuro', icon: Moon },
    { key: 'system', label: 'Sistema', icon: Smartphone },
];

interface AccordionSectionProps {
    title: string;
    icon: React.ReactNode;
    children: React.ReactNode;
    isExpanded: boolean;
    onToggle: () => void;
    colors: any;
    isDanger?: boolean;
}

function AccordionSection({ title, icon, children, isExpanded, onToggle, colors, isDanger }: AccordionSectionProps) {
    return (
        <View className="mt-4">
            <TouchableOpacity
                onPress={onToggle}
                activeOpacity={0.7}
                style={{
                    backgroundColor: colors.surface,
                    borderColor: isDanger ? '#EF444444' : colors.border,
                }}
                className={`flex-row items-center justify-between p-4 rounded-t-[24px] border ${!isExpanded ? 'rounded-b-[24px]' : ''}`}
            >
                <View className="flex-row items-center">
                    <View style={{ backgroundColor: isDanger ? '#EF444422' : colors.surfaceHover }} className="p-2 rounded-xl mr-3">
                        {icon}
                    </View>
                    <Text style={{ color: isDanger ? '#EF4444' : colors.textPrimary }} className="font-bold uppercase tracking-widest text-[10px]">
                        {title}
                    </Text>
                </View>
                <View style={{ transform: [{ rotate: isExpanded ? '90deg' : '0deg' }] }}>
                    <ChevronRight size={16} color={isDanger ? '#EF4444' : colors.textMuted} />
                </View>
            </TouchableOpacity>

            {isExpanded && (
                <View
                    style={{ backgroundColor: colors.surface, borderColor: isDanger ? '#EF444444' : colors.border }}
                    className="border-x border-b rounded-b-[24px] overflow-hidden"
                >
                    {children}
                </View>
            )}
        </View>
    );
}

export function UserSettingsModal({ isOpen, onClose }: UserSettingsModalProps) {
    const {
        firstName,
        user,
        isGhostMode,
        toggleGhostMode,
        language,
        setLanguage,
        incomes,
        currentPlan,
        billingCycle,
        expirationDate,
        email,
        guideStep,
        setGuideStep,
        logout,
        setSubscriptionModalOpen,
        notificationPreferences,
        updateNotificationPreferences,
        skipTutorial
    } = useAppStore();
    const { preference, setPreference, colors, isDark } = useTheme();
    const [isIncomeModalOpen, setIsIncomeModalOpen] = React.useState(false);
    const [isSecurityModalOpen, setIsSecurityModalOpen] = React.useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = React.useState(false);
    const [wantsToViewPlans, setWantsToViewPlans] = React.useState(false);
    const [expandedSection, setExpandedSection] = React.useState<string | null>(null);
    const [shouldCloseParent, setShouldCloseParent] = React.useState(false);

    const toggleSection = (section: string) => {
        setExpandedSection(expandedSection === section ? null : section);
    };

    const handleViewPlans = () => {
        setWantsToViewPlans(true);
        onClose();
    };

    const handleFullyClosed = () => {
        if (wantsToViewPlans) {
            setSubscriptionModalOpen(true);
            setWantsToViewPlans(false);
        }
    };

    const totalIncome = React.useMemo(() => getTotalIncome(incomes), [incomes]);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Configuración" onFullyClosed={handleFullyClosed}>
            <ScrollView className="space-y-4 px-4 py-4 pb-20" showsVerticalScrollIndicator={false}>

                {/* User Info Section */}
                <View className="items-center py-6">
                    <View className="w-20 h-20 rounded-full items-center justify-center border-2 mb-3"
                        style={{ backgroundColor: colors.surfaceHover, borderColor: colors.border }}>
                        <UserCircle size={48} color={colors.textPrimary} />
                    </View>
                    <View className="flex-row items-center mt-3 gap-2">
                        <Text style={{ color: colors.textPrimary }} className="text-xl font-bold">
                            {firstName || user?.displayName || 'Usuario'}
                        </Text>
                        <View style={{ backgroundColor: currentPlan === 'Elite' ? '#FBBF24' : currentPlan === 'Pro' ? colors.textPrimary : colors.surfaceHover }} className="px-2 py-0.5 rounded-full">
                            <Text style={{ color: (currentPlan === 'Elite' || currentPlan === 'Pro') ? colors.background : colors.textMuted }} className="text-[10px] font-bold uppercase tracking-tighter">
                                {currentPlan}{billingCycle ? ` (${billingCycle === 'yearly' ? 'Anual' : 'Mensual'})` : ''}
                            </Text>
                        </View>
                    </View>
                    <Text style={{ color: colors.textMuted }} className="text-xs mb-1">
                        {user?.email || 'Sin correo vinculado'}
                    </Text>

                    {expirationDate && currentPlan !== 'Gratis' && (
                        <View className="mt-4 items-center bg-zinc-100 dark:bg-zinc-900 px-4 py-2 rounded-2xl">
                             <Text style={{ color: colors.textMuted }} className="text-[9px] uppercase font-black tracking-[2px] mb-0.5">
                                PRÓXIMA RENOVACIÓN
                            </Text>
                            <Text style={{ color: colors.textPrimary }} className="text-[13px] font-bold">
                                {new Date(expirationDate).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Top Level Quick Actions */}
                <View className="space-y-2">
                    {/* Subscription Plan */}
                    <TouchableOpacity
                        className="flex-row items-center justify-between p-4 rounded-[24px]"
                        style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
                        onPress={handleViewPlans}
                    >
                        <View className="flex-row items-center">
                            <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-lg mr-3">
                                <Crown size={18} color={currentPlan !== 'Gratis' ? '#FBBF24' : colors.textPrimary} fill={currentPlan !== 'Gratis' ? '#FBBF24' : 'transparent'} />
                            </View>
                            <View>
                                <Text style={{ color: colors.textPrimary }} className="font-semibold">Plan de Suscripción</Text>
                                <Text style={{ color: colors.textMuted }} className="text-[10px]">
                                    {currentPlan === 'Gratis' ? 'Descubre Scope Premium' : `Suscripción ${billingCycle === 'yearly' ? 'Anual' : 'Mensual'} activa`}
                                </Text>
                            </View>
                        </View>
                        <View className="flex-row items-center gap-2">
                             {currentPlan !== 'Gratis' && (
                                <TouchableOpacity 
                                    onPress={() => Linking.openURL('https://apps.apple.com/account/subscriptions')}
                                    className="px-2 py-1 bg-zinc-200 dark:bg-zinc-800 rounded-lg"
                                >
                                    <Text style={{ color: colors.textPrimary }} className="text-[10px] font-bold">Gestionar</Text>
                                </TouchableOpacity>
                            )}
                            <ChevronRight size={16} color={colors.textMuted} />
                        </View>
                    </TouchableOpacity>

                    {/* Income Manager */}
                    <TouchableOpacity
                        className="flex-row items-center justify-between p-4 rounded-[24px] mt-2"
                        style={{
                            backgroundColor: colors.surface,
                            borderWidth: 1,
                            borderColor: colors.border,
                            zIndex: guideStep === 'income_manager' ? 100 : 1,
                            elevation: guideStep === 'income_manager' ? 10 : 0
                        }}
                        onPress={() => {
                            if (guideStep === 'income_manager') {
                                setGuideStep('add_income');
                            }
                            setIsIncomeModalOpen(true);
                        }}
                    >
                        <View className="flex-row items-center">
                            <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-lg mr-3">
                                <DollarSign size={16} color={colors.textPrimary} />
                            </View>
                            <View>
                                <Text style={{ color: colors.textPrimary }} className="font-medium">Income Manager</Text>
                                <Text style={{ color: colors.textMuted }} className="text-[10px]">Total: {formatCurrency(totalIncome)} ({incomes.length})</Text>
                            </View>
                        </View>
                        <ChevronRight size={16} color={colors.textMuted} />

                        <GuidePulse
                            visible={guideStep === 'income_manager'}
                            message="En esta sección podras configurar todos tus ingresos"
                            position={{ top: 10, right: 20 }}
                            messageOffset={{ x: -35, y: 0 }}
                            onSkip={skipTutorial}
                        />
                    </TouchableOpacity>
                </View>

                {/* Preferences Accordion */}
                <AccordionSection
                    title="Preferencias"
                    icon={<Smartphone size={18} color={colors.textPrimary} />}
                    isExpanded={expandedSection === 'preferences'}
                    onToggle={() => toggleSection('preferences')}
                    colors={colors}
                >
                    <View className="p-4">
                        <View className="flex-row items-center mb-3">
                            <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-lg mr-3">
                                <Sun size={16} color={colors.textPrimary} />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="font-medium">Apariencia</Text>
                        </View>
                        <View
                            style={{ backgroundColor: colors.background, borderColor: colors.border }}
                            className="flex-row rounded-2xl p-1 border"
                        >
                            {THEME_OPTIONS.map(({ key, label, icon: Icon }) => {
                                const isActive = preference === key;
                                return (
                                    <TouchableOpacity
                                        key={key}
                                        onPress={() => setPreference(key)}
                                        style={[
                                            {
                                                flex: 1,
                                                paddingVertical: 10,
                                                borderRadius: 14,
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexDirection: 'row',
                                                gap: 6,
                                            },
                                            isActive && {
                                                backgroundColor: colors.textPrimary,
                                            },
                                        ]}
                                        activeOpacity={0.7}
                                    >
                                        <Icon
                                            size={14}
                                            color={isActive ? colors.background : colors.textMuted}
                                        />
                                        <Text
                                            style={{
                                                color: isActive ? colors.background : colors.textMuted,
                                                fontSize: 13,
                                                fontWeight: isActive ? '700' : '500',
                                            }}
                                        >
                                            {label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>

                    {/* Language */}
                    <TouchableOpacity
                        className="flex-row items-center justify-between p-4"
                        style={{ borderTopWidth: 1, borderTopColor: colors.border }}
                        onPress={() => setLanguage(language === 'es' ? 'en' : 'es')}
                    >
                        <View className="flex-row items-center">
                            <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-lg mr-3">
                                <Globe size={16} color={colors.textPrimary} />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="font-medium">Idioma</Text>
                        </View>
                        <View className="flex-row items-center">
                            <Text style={{ color: colors.textMuted }} className="text-sm mr-2">{language === 'es' ? 'Español' : 'English'}</Text>
                            <ChevronRight size={16} color={colors.textMuted} />
                        </View>
                    </TouchableOpacity>
                </AccordionSection>

                {/* Security Accordion */}
                <AccordionSection
                    title="Seguridad"
                    icon={<Lock size={18} color={colors.textPrimary} />}
                    isExpanded={expandedSection === 'security'}
                    onToggle={() => toggleSection('security')}
                    colors={colors}
                >
                    <TouchableOpacity
                        className="flex-row items-center justify-between p-4"
                        style={{ borderTopWidth: 1, borderTopColor: colors.border }}
                        onPress={() => setIsSecurityModalOpen(true)}
                    >
                        <View className="flex-row items-center">
                            <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-lg mr-3">
                                <Lock size={16} color={colors.textPrimary} />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="font-medium">Cambiar Email/Contraseña</Text>
                        </View>
                        <ChevronRight size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                </AccordionSection>

                {/* Notifications Accordion */}
                <AccordionSection
                    title="Notificaciones"
                    icon={<Bell size={18} color={colors.textPrimary} />}
                    isExpanded={expandedSection === 'notifications'}
                    onToggle={() => toggleSection('notifications')}
                    colors={colors}
                >
                    <View className="px-4 py-2">
                        {/* Preference Toggles */}
                        <View className="space-y-1">
                            <View className="flex-row items-center justify-between py-3">
                                <View className="flex-1 mr-4">
                                    <Text style={{ color: colors.textPrimary }} className="font-medium">Hub Colaborativo</Text>
                                    <Text style={{ color: colors.textMuted }} className="text-[10px]">Gastos compartidos y actividad de grupos</Text>
                                </View>
                                <Switch
                                    value={notificationPreferences.hub}
                                    onValueChange={(val) => updateNotificationPreferences({ hub: val })}
                                    trackColor={{ false: colors.border, true: colors.textPrimary }}
                                    thumbColor={notificationPreferences.hub ? colors.background : '#f4f3f4'}
                                />
                            </View>

                            <View style={{ borderTopWidth: 1, borderTopColor: colors.border }} className="flex-row items-center justify-between py-3">
                                <View className="flex-1 mr-4">
                                    <Text style={{ color: colors.textPrimary }} className="font-medium">Tarjetas de Crédito</Text>
                                    <Text style={{ color: colors.textMuted }} className="text-[10px]">Recordatorios de fechas de corte y pago</Text>
                                </View>
                                <Switch
                                    value={notificationPreferences.cards}
                                    onValueChange={(val) => updateNotificationPreferences({ cards: val })}
                                    trackColor={{ false: colors.border, true: colors.textPrimary }}
                                    thumbColor={notificationPreferences.cards ? colors.background : '#f4f3f4'}
                                />
                            </View>

                            <View style={{ borderTopWidth: 1, borderTopColor: colors.border }} className="flex-row items-center justify-between py-3">
                                <View className="flex-1 mr-4">
                                    <Text style={{ color: colors.textPrimary }} className="font-medium">Planner (Buckets)</Text>
                                    <Text style={{ color: colors.textMuted }} className="text-[10px]">Alertas cuando llegas a límites de gasto</Text>
                                </View>
                                <Switch
                                    value={notificationPreferences.planner}
                                    onValueChange={(val) => updateNotificationPreferences({ planner: val })}
                                    trackColor={{ false: colors.border, true: colors.textPrimary }}
                                    thumbColor={notificationPreferences.planner ? colors.background : '#f4f3f4'}
                                />
                            </View>

                            <View style={{ borderTopWidth: 1, borderTopColor: colors.border }} className="flex-row items-center justify-between py-3">
                                <View className="flex-1 mr-4">
                                    <Text style={{ color: colors.textPrimary }} className="font-medium">Resumen Mensual</Text>
                                    <Text style={{ color: colors.textMuted }} className="text-[10px]">Balance libre al inicio de cada mes</Text>
                                </View>
                                <Switch
                                    value={notificationPreferences.monthlySummary}
                                    onValueChange={(val) => updateNotificationPreferences({ monthlySummary: val })}
                                    trackColor={{ false: colors.border, true: colors.textPrimary }}
                                    thumbColor={notificationPreferences.monthlySummary ? colors.background : '#f4f3f4'}
                                />
                            </View>
                        </View>
                    </View>
                </AccordionSection>

                {/* Data Accordion */}
                <AccordionSection
                    title="Datos y Almacenamiento"
                    icon={<Download size={18} color={colors.textPrimary} />}
                    isExpanded={expandedSection === 'data'}
                    onToggle={() => toggleSection('data')}
                    colors={colors}
                >
                    <TouchableOpacity
                        className="flex-row items-center justify-between p-4"
                        onPress={async () => {
                            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                            await exportDataToExcel();
                        }}
                    >
                        <View className="flex-row items-center">
                            <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-lg mr-3">
                                <Download size={16} color={colors.textPrimary} />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="font-medium">Descargar mis datos</Text>
                        </View>
                        <ChevronRight size={16} color={colors.textMuted} />
                    </TouchableOpacity>

                    {/* Delete Account */}
                    <TouchableOpacity
                        className="flex-row items-center justify-between p-4"
                        style={{ borderTopWidth: 1, borderTopColor: colors.border }}
                        onPress={() => {
                            setIsDeleteModalOpen(true);
                        }}
                    >
                        <View className="flex-row items-center">
                            <View style={{ backgroundColor: '#EF444422' }} className="p-2 rounded-lg mr-3">
                                <Trash2 size={16} color="#EF4444" />
                            </View>
                            <View>
                                <Text style={{ color: '#EF4444' }} className="font-medium">Eliminar Cuenta</Text>
                                <Text style={{ color: colors.textMuted }} className="text-[10px]">Borrar datos permanentemente</Text>
                            </View>
                        </View>
                        <ChevronRight size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                </AccordionSection>

                {/* Support Accordion */}
                <AccordionSection
                    title="Ayuda y Comunidad"
                    icon={<HelpCircle size={18} color={colors.textPrimary} />}
                    isExpanded={expandedSection === 'support'}
                    onToggle={() => toggleSection('support')}
                    colors={colors}
                >
                    <TouchableOpacity
                        className="flex-row items-center justify-between p-4"
                        onPress={() => Linking.openURL('https://scope-finance.com/faq')}
                    >
                        <View className="flex-row items-center">
                            <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-lg mr-3">
                                <HelpCircle size={16} color={colors.textPrimary} />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="font-medium">Centro de Ayuda</Text>
                        </View>
                        <ChevronRight size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        className="flex-row items-center justify-between p-4"
                        style={{ borderTopWidth: 1, borderTopColor: colors.border }}
                        onPress={() => Linking.openURL('mailto:soporte@scope.app?subject=Feedback%20de%20Scope')}
                    >
                        <View className="flex-row items-center">
                            <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-lg mr-3">
                                <MessageSquare size={16} color={colors.textPrimary} />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="font-medium">Enviar Comentarios</Text>
                        </View>
                        <ChevronRight size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        className="flex-row items-center justify-between p-4"
                        style={{ borderTopWidth: 1, borderTopColor: colors.border }}
                        onPress={() => {
                            const url = Platform.OS === 'ios'
                                ? 'https://apps.apple.com/app/scope' // Placeholder
                                : 'market://details?id=com.scope.app'; // Placeholder
                            Linking.openURL(url).catch(() => {
                                Alert.alert("No disponible", "No se pudo abrir la tienda de aplicaciones. Intenta más tarde.");
                            });
                        }}
                    >
                        <View className="flex-row items-center">
                            <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-lg mr-3">
                                <Star size={16} color={colors.textPrimary} />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="font-medium">Calificar Scope</Text>
                        </View>
                        <ChevronRight size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        className="flex-row items-center justify-between p-4"
                        style={{ borderTopWidth: 1, borderTopColor: colors.border }}
                        onPress={() => {
                            Share.share({
                                message: '¡Hola! Estoy usando Scope para organizar mis finanzas y me encanta. Pruébalo hoy: https://getscope.app',
                                title: 'Scope - Libertad Financiera'
                            });
                        }}
                    >
                        <View className="flex-row items-center">
                            <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-lg mr-3">
                                <Share2 size={16} color={colors.textPrimary} />
                            </View>
                            <Text style={{ color: colors.textPrimary }} className="font-medium">Compartir con amigos</Text>
                        </View>
                        <ChevronRight size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                </AccordionSection>

                {/* App Info Section */}
                <View className="mt-8 items-center opacity-50">
                    <View className="flex-row items-center mb-1">
                        <Info size={12} color={colors.textMuted} style={{ marginRight: 4 }} />
                        <Text style={{ color: colors.textMuted }} className="text-[10px] font-medium">Scope v1.0.0</Text>
                    </View>
                    <Text style={{ color: colors.textMuted }} className="text-[9px]">Crafted with obsession for your freedom</Text>
                </View>

                {/* Log Out */}
                <TouchableOpacity
                    className="flex-row items-center justify-center py-6 mt-4"
                    onPress={async () => {
                        await signOut(auth);
                        logout();
                        onClose();
                    }}
                >
                    <LogOut size={18} color="#EF4444" style={{ marginRight: 8 }} />
                    <Text className="text-red-500 font-bold">Cerrar Sesión</Text>
                </TouchableOpacity>

                <Button
                    className="w-full h-14 mb-10"
                    style={{ backgroundColor: colors.surfaceHover }}
                    variant="secondary"
                    onPress={onClose}
                    label="Volver"
                />

            </ScrollView>

            <IncomeManagerModal
                isOpen={isIncomeModalOpen}
                onClose={() => setIsIncomeModalOpen(false)}
                onSuccess={() => {
                    setIsIncomeModalOpen(false);
                    setShouldCloseParent(true);
                }}
                onFullyClosed={() => {
                    if (shouldCloseParent) {
                        setShouldCloseParent(false);
                        onClose();
                    }
                }}
            />

            <SecuritySettingsModal
                isOpen={isSecurityModalOpen}
                onClose={() => setIsSecurityModalOpen(false)}
            />

            <DeleteAccountModal
                isOpen={isDeleteModalOpen}
                onParentClose={onClose}
                onClose={() => setIsDeleteModalOpen(false)}
            />
        </Modal>
    );
}
