import * as React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch } from 'react-native';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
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
} from 'lucide-react-native';

import { useAppStore, getTotalIncome } from '../../store/appStore';
import { useTheme, ThemePreference } from '../../context/ThemeContext';
import { auth } from '../../services/firebase/firebase';
import { signOut } from 'firebase/auth';

import { IncomeManagerModal } from './IncomeManagerModal';
import { formatCurrency } from '../../utils/currency';

interface UserSettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const THEME_OPTIONS: { key: ThemePreference; label: string; icon: typeof Sun }[] = [
    { key: 'light', label: 'Claro', icon: Sun },
    { key: 'dark', label: 'Oscuro', icon: Moon },
    { key: 'system', label: 'Sistema', icon: Smartphone },
];

export function UserSettingsModal({ isOpen, onClose }: UserSettingsModalProps) {
    const { user, isGhostMode, toggleGhostMode, language, setLanguage, incomes, currentPlan, logout, setSubscriptionModalOpen } = useAppStore();
    const { preference, setPreference, colors, isDark } = useTheme();
    const [isIncomeModalOpen, setIsIncomeModalOpen] = React.useState(false);
    const [wantsToViewPlans, setWantsToViewPlans] = React.useState(false);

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
            <ScrollView className="space-y-6" showsVerticalScrollIndicator={false}>

                {/* User Info Section */}
                <View className="items-center py-6">
                    <View className="w-20 h-20 rounded-full items-center justify-center border-2 mb-3"
                        style={{ backgroundColor: colors.surfaceHover, borderColor: colors.border }}>
                        <UserCircle size={48} color={colors.textPrimary} />
                    </View>
                    <Text style={{ color: colors.textPrimary }} className="text-xl font-bold">
                        {user?.displayName || 'Usuario'}
                    </Text>
                    <Text style={{ color: colors.textMuted }} className="text-sm">
                        {user?.email || 'Sin correo vinculado'}
                    </Text>
                </View>

                {/* Account Settings */}
                <View>
                    <Text style={{ color: colors.textMuted }} className="text-[10px] font-bold uppercase tracking-widest mb-4 ml-2">Cuenta y Privacidad</Text>

                    <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="rounded-[24px] overflow-hidden border">
                        {/* Ghost Mode Toggle */}
                        <View className="flex-row items-center justify-between p-4">
                            <View className="flex-row items-center">
                                <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-xl mr-3">
                                    <Shield size={18} color={colors.textPrimary} />
                                </View>
                                <View>
                                    <Text style={{ color: colors.textPrimary }} className="font-medium">Ghost Mode</Text>
                                    <Text style={{ color: colors.textMuted }} className="text-[10px]">Ocultar montos sensibles</Text>
                                </View>
                            </View>
                            <Switch
                                value={isGhostMode}
                                onValueChange={toggleGhostMode}
                                trackColor={{ false: colors.border, true: colors.textPrimary }}
                                thumbColor={isGhostMode ? colors.background : colors.textMuted}
                            />
                        </View>

                        {/* Subscription Plan */}
                        <TouchableOpacity
                            className="flex-row items-center justify-between p-4"
                            style={{ borderTopWidth: 1, borderTopColor: colors.border }}
                            onPress={handleViewPlans}
                        >
                            <View className="flex-row items-center">
                                <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-xl mr-3">
                                    <CreditCard size={18} color={colors.textPrimary} />
                                </View>
                                <View>
                                    <Text style={{ color: colors.textPrimary }} className="font-medium">Plan de Suscripción</Text>
                                    <Text style={{ color: colors.textMuted }} className="text-[10px]">{currentPlan}</Text>
                                </View>
                            </View>
                            <ChevronRight size={16} color={colors.textMuted} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Preferences */}
                <View className="mt-6">
                    <Text style={{ color: colors.textMuted }} className="text-[10px] font-bold uppercase tracking-widest mb-4 ml-2">Preferencias</Text>

                    <View style={{ backgroundColor: colors.surface, borderColor: colors.border }} className="rounded-[24px] overflow-hidden border">

                        {/* ════ Appearance / Theme Selector ════ */}
                        <View className="p-4">
                            <View className="flex-row items-center mb-3">
                                <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-xl mr-3">
                                    <Sun size={18} color={colors.textPrimary} />
                                </View>
                                <Text style={{ color: colors.textPrimary }} className="font-medium">Apariencia</Text>
                            </View>

                            {/* Segmented Control */}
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

                        {/* Income Manager */}
                        <TouchableOpacity
                            className="flex-row items-center justify-between p-4"
                            style={{ borderTopWidth: 1, borderTopColor: colors.border }}
                            onPress={() => setIsIncomeModalOpen(true)}
                        >
                            <View className="flex-row items-center">
                                <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-xl mr-3">
                                    <DollarSign size={18} color={colors.textPrimary} />
                                </View>
                                <View>
                                    <Text style={{ color: colors.textPrimary }} className="font-medium">Income Manager</Text>
                                    <Text style={{ color: colors.textMuted }} className="text-[10px]">Total: {formatCurrency(totalIncome)} ({incomes.length})</Text>
                                </View>
                            </View>
                            <ChevronRight size={16} color={colors.textMuted} />
                        </TouchableOpacity>

                        {/* Language */}
                        <TouchableOpacity
                            className="flex-row items-center justify-between p-4"
                            style={{ borderTopWidth: 1, borderTopColor: colors.border }}
                            onPress={() => setLanguage(language === 'es' ? 'en' : 'es')}
                        >
                            <View className="flex-row items-center">
                                <View style={{ backgroundColor: colors.surfaceHover }} className="p-2 rounded-xl mr-3">
                                    <Globe size={18} color={colors.textPrimary} />
                                </View>
                                <Text style={{ color: colors.textPrimary }} className="font-medium">Idioma</Text>
                            </View>
                            <View className="flex-row items-center">
                                <Text style={{ color: colors.textMuted }} className="text-sm mr-2">{language === 'es' ? 'Español' : 'English'}</Text>
                                <ChevronRight size={16} color={colors.textMuted} />
                            </View>
                        </TouchableOpacity>
                    </View>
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
            />
        </Modal>
    );
}

