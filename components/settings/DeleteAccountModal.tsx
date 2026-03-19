import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Modal } from '../ui/Modal';
import { useTheme } from '../../context/ThemeContext';
import { useAppStore } from '../../store/appStore';
import { auth } from '../../services/firebase/firebase';
import { deleteUser } from 'firebase/auth';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AlertTriangle, Trash2, ShieldAlert, CheckSquare, Square } from 'lucide-react-native';

interface DeleteAccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    onParentClose?: () => void;
    onFullyClosed?: () => void;
}

export function DeleteAccountModal({ isOpen, onClose, onParentClose, onFullyClosed }: DeleteAccountModalProps) {
    const { colors, isDark } = useTheme();
    const { user, purgeUserData, firstName, logout } = useAppStore();
    const [step, setStep] = useState(1);
    const [nameInput, setNameInput] = useState('');
    const [hasConfirmedRisks, setHasConfirmedRisks] = useState(false);
    const [loading, setLoading] = useState(false);
    const [shouldCloseParent, setShouldCloseParent] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setStep(1);
            setNameInput('');
            setHasConfirmedRisks(false);
        }
    }, [isOpen]);

    const displayName = firstName || user?.displayName || 'Usuario';

    const handleDelete = async () => {
        const uid = user?.uid;
        const currentUser = auth.currentUser;
        
        // Critical Action Haptics
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

        // Immediate UI feedback: Close modals and trigger logout transition
        onClose();
        if (onParentClose) {
            setShouldCloseParent(true);
        }
        
        logout();
        router.replace('/');

        try {
            // Background cleanup
            if (uid) {
                await purgeUserData(uid);
            }
            if (currentUser) {
                try {
                    await deleteUser(currentUser);
                } catch (err) {
                    console.warn("Background deleteUser failed:", err);
                    await auth.signOut();
                }
            }
        } catch (error: any) {
            console.error("Background deletion error:", error);
        }
    };

    const nextStep = () => {
        if (step === 1 && nameInput.trim().toLowerCase() !== displayName.trim().toLowerCase()) {
            Alert.alert("Verificación fallida", `El nombre ingresado no coincide con "${displayName}".`);
            return;
        }
        setStep(step + 1);
    };

    const renderContent = () => {
        if (step === 1) {
            return (
                <View className="space-y-4">
                    <View className="items-center mb-2">
                        <View className="bg-red-500/10 p-4 rounded-full">
                            <ShieldAlert size={32} color="#EF4444" />
                        </View>
                    </View>
                    <Text style={{ color: colors.textPrimary }} className="text-center font-bold text-lg">
                        Confirmación de Identidad
                    </Text>
                    <Text style={{ color: colors.textMuted }} className="text-center text-sm px-2">
                        Para continuar, escribe tu nombre tal cual aparece en tu perfil:{"\n"}
                        <Text className="font-bold">"{displayName}"</Text>
                    </Text>
                    <TextInput
                        placeholder="Escribe tu nombre aquí"
                        placeholderTextColor={colors.textMuted}
                        value={nameInput}
                        onChangeText={setNameInput}
                        style={{ backgroundColor: colors.surfaceHover, color: colors.textPrimary, textAlign: 'center' }}
                        className="p-4 rounded-2xl font-medium mt-2"
                        autoCapitalize="none"
                    />
                    <TouchableOpacity
                        onPress={nextStep}
                        className="bg-red-500 py-4 rounded-2xl items-center mt-4"
                        disabled={!nameInput}
                        style={{ opacity: !nameInput ? 0.6 : 1 }}
                    >
                        <Text className="text-white font-bold">Continuar</Text>
                    </TouchableOpacity>
                </View>
            );
        }

        if (step === 2) {
            return (
                <View className="space-y-4">
                    <View className="items-center mb-2">
                        <View className="bg-orange-500/10 p-4 rounded-full">
                            <AlertTriangle size={32} color="#F97316" />
                        </View>
                    </View>
                    <Text style={{ color: colors.textPrimary }} className="text-center font-bold text-lg">
                        Advertencia Crítica
                    </Text>
                    <View style={{ backgroundColor: colors.surfaceHover }} className="p-4 rounded-2xl">
                        <Text style={{ color: colors.textPrimary }} className="text-sm leading-6">
                            Esta acción es <Text className="font-bold text-red-500 uppercase">irreversible</Text>. Al borrar tu cuenta:
                        </Text>
                        <View className="mt-2 space-y-1">
                            <Text style={{ color: colors.textMuted }} className="text-xs">• Se borrarán todos tus gastos y presupuestos.</Text>
                            <Text style={{ color: colors.textMuted }} className="text-xs">• Perderás acceso a tus tarjetas y compromisos.</Text>
                            <Text style={{ color: colors.textMuted }} className="text-xs">• Serás eliminado de todos tus grupos compartidos.</Text>
                            <Text style={{ color: colors.textMuted }} className="text-xs">• Tu perfil será eliminado para siempre.</Text>
                        </View>
                    </View>
                    <TouchableOpacity 
                        onPress={() => setHasConfirmedRisks(!hasConfirmedRisks)}
                        className="flex-row items-center p-4 rounded-2xl mt-2"
                        style={{ backgroundColor: colors.surfaceHover }}
                    >
                        {hasConfirmedRisks ? (
                            <CheckSquare size={20} color={colors.textPrimary} />
                        ) : (
                            <Square size={20} color={colors.textMuted} />
                        )}
                        <Text style={{ color: colors.textPrimary }} className="ml-3 text-sm font-medium flex-1">
                            He descargado mis datos (opcional) y acepto que esta acción no se puede deshacer.
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={nextStep}
                        className="bg-red-500 py-4 rounded-2xl items-center mt-4"
                        disabled={!hasConfirmedRisks}
                        style={{ opacity: !hasConfirmedRisks ? 0.6 : 1 }}
                    >
                        <Text className="text-white font-bold">Entiendo los riesgos, continuar</Text>
                    </TouchableOpacity>
                </View>
            );
        }

        return (
            <View className="space-y-4">
                <View className="items-center mb-2">
                    <View className="bg-red-500/10 p-4 rounded-full">
                        <Trash2 size={32} color="#EF4444" />
                    </View>
                </View>
                <Text style={{ color: colors.textPrimary }} className="text-center font-bold text-lg">
                    ¿Estás absolutamente seguro?
                </Text>
                <Text style={{ color: colors.textMuted }} className="text-center text-sm px-4">
                    Toda tu información de Scope será borrada de nuestros servidores inmediatamente.
                </Text>
                
                <TouchableOpacity
                    onPress={handleDelete}
                    style={{ backgroundColor: isDark ? '#FFFFFF' : '#000000' }}
                    className="py-4 rounded-2xl items-center mt-6 flex-row justify-center"
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} />
                    ) : (
                        <View className="flex-row items-center">
                            <Trash2 size={18} color={isDark ? '#000000' : '#FFFFFF'} />
                            <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-bold ml-2">
                                Eliminar Cuenta Permanentemente
                            </Text>
                        </View>
                    )}
                </TouchableOpacity>
            </View>
        );
    };

    return (
        <Modal 
            isOpen={isOpen} 
            onClose={onClose} 
            title="Eliminar Cuenta"
            onFullyClosed={() => {
                if (shouldCloseParent && onParentClose) {
                    onParentClose();
                }
                if (onFullyClosed) onFullyClosed();
            }}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                className="px-6 pb-12 pt-2"
            >
                {renderContent()}
                <View style={{ height: Platform.OS === 'ios' ? 20 : 0 }} />
            </KeyboardAvoidingView>
        </Modal>
    );
}
