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
} from 'lucide-react-native';

import { useAppStore, getTotalIncome } from '../../store/appStore';

import { IncomeManagerModal } from './IncomeManagerModal';
import { SubscriptionPlanModal } from './SubscriptionPlanModal';
import { formatCurrency } from '../../utils/currency';

interface UserSettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function UserSettingsModal({ isOpen, onClose }: UserSettingsModalProps) {
    const { isGhostMode, toggleGhostMode, language, setLanguage, incomes, currentPlan } = useAppStore();
    const [isIncomeModalOpen, setIsIncomeModalOpen] = React.useState(false);
    const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = React.useState(false);

    const totalIncome = React.useMemo(() => getTotalIncome(incomes), [incomes]);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Configuración">
            <ScrollView className="space-y-6" showsVerticalScrollIndicator={false}>

                {/* User Info Section */}
                <View className="items-center py-6">
                    <View className="w-20 h-20 rounded-full bg-zinc-800 items-center justify-center border-2 border-zinc-700 mb-3">
                        <UserCircle size={48} color="#E0E0E0" />
                    </View>
                    <Text className="text-white text-xl font-bold">Miguel Z.</Text>
                    <Text className="text-zinc-500 text-sm">miguel@scope.app</Text>
                </View>

                {/* Account Settings */}
                <View>
                    <Text className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-4 ml-2">Cuenta y Privacidad</Text>

                    <View className="bg-[#1A1A1A] rounded-[24px] overflow-hidden border border-zinc-800">
                        {/* Ghost Mode Toggle */}
                        <View className="flex-row items-center justify-between p-4">
                            <View className="flex-row items-center">
                                <View className="p-2 bg-zinc-800 rounded-xl mr-3">
                                    <Shield size={18} color="#E0E0E0" />
                                </View>
                                <View>
                                    <Text className="text-white font-medium">Ghost Mode</Text>
                                    <Text className="text-zinc-500 text-[10px]">Ocultar montos sensibles</Text>
                                </View>
                            </View>
                            <Switch
                                value={isGhostMode}
                                onValueChange={toggleGhostMode}
                                trackColor={{ false: '#333', true: '#E0E0E0' }}
                                thumbColor={isGhostMode ? '#000' : '#888'}
                            />
                        </View>

                        {/* Subscription Plan */}
                        <TouchableOpacity
                            className="flex-row items-center justify-between p-4 border-t border-zinc-800/50"
                            onPress={() => setIsSubscriptionModalOpen(true)}
                        >
                            <View className="flex-row items-center">
                                <View className="p-2 bg-zinc-800 rounded-xl mr-3">
                                    <CreditCard size={18} color="#E0E0E0" />
                                </View>
                                <View>
                                    <Text className="text-white font-medium">Plan de Suscripción</Text>
                                    <Text className="text-zinc-500 text-[10px]">{currentPlan}</Text>
                                </View>
                            </View>
                            <ChevronRight size={16} color="#444" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Preferences */}
                <View className="mt-6">
                    <Text className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-4 ml-2">Preferencias</Text>

                    <View className="bg-[#1A1A1A] rounded-[24px] overflow-hidden border border-zinc-800">
                        {/* Income Manager */}
                        <TouchableOpacity
                            className="flex-row items-center justify-between p-4 border-b border-zinc-800/50"
                            onPress={() => setIsIncomeModalOpen(true)}
                        >
                            <View className="flex-row items-center">
                                <View className="p-2 bg-zinc-800 rounded-xl mr-3">
                                    <DollarSign size={18} color="#E0E0E0" />
                                </View>
                                <View>
                                    <Text className="text-white font-medium">Income Manager</Text>
                                    <Text className="text-zinc-500 text-[10px]">Total: {formatCurrency(totalIncome)} ({incomes.length})</Text>
                                </View>
                            </View>
                            <ChevronRight size={16} color="#444" />
                        </TouchableOpacity>

                        {/* Language */}
                        <TouchableOpacity
                            className="flex-row items-center justify-between p-4"
                            onPress={() => setLanguage(language === 'es' ? 'en' : 'es')}
                        >
                            <View className="flex-row items-center">
                                <View className="p-2 bg-zinc-800 rounded-xl mr-3">
                                    <Globe size={18} color="#E0E0E0" />
                                </View>
                                <Text className="text-white font-medium">Idioma</Text>
                            </View>
                            <View className="flex-row items-center">
                                <Text className="text-zinc-500 text-sm mr-2">{language === 'es' ? 'Español' : 'English'}</Text>
                                <ChevronRight size={16} color="#444" />
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Log Out */}
                <TouchableOpacity className="flex-row items-center justify-center py-6 mt-4">
                    <LogOut size={18} color="#EF4444" style={{ marginRight: 8 }} />
                    <Text className="text-red-500 font-bold">Cerrar Sesión</Text>
                </TouchableOpacity>

                <Button
                    className="w-full h-14 bg-zinc-800 mb-10"
                    variant="secondary"
                    onPress={onClose}
                    label="Volver"
                />

            </ScrollView>

            <IncomeManagerModal
                isOpen={isIncomeModalOpen}
                onClose={() => setIsIncomeModalOpen(false)}
            />

            <SubscriptionPlanModal
                isOpen={isSubscriptionModalOpen}
                onClose={() => setIsSubscriptionModalOpen(false)}
            />
        </Modal>
    );
}
