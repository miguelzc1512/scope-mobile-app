import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Modal } from '../ui/Modal';
import { useTheme } from '../../context/ThemeContext';
import { useAppStore } from '../../store/appStore';
import { auth } from '../../services/firebase/firebase';
import {
    updateEmail,
    updatePassword,
    reauthenticateWithCredential,
    EmailAuthProvider,
    GoogleAuthProvider,
    OAuthProvider
} from 'firebase/auth';
import { Lock, Mail, ChevronRight, AlertCircle } from 'lucide-react-native';

interface SecuritySettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function SecuritySettingsModal({ isOpen, onClose }: SecuritySettingsModalProps) {
    const { colors, isDark } = useTheme();
    const { user } = useAppStore();
    const [step, setStep] = useState<'selection' | 'reauth' | 'updateEmail' | 'updatePassword'>('selection');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newEmail, setNewEmail] = useState(user?.email || '');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const providerId = user?.providerData[0]?.providerId;
    const isSocialLogin = providerId === 'google.com' || providerId === 'apple.com';

    const handleReauthenticate = async () => {
        if (!currentPassword) {
            Alert.alert("Error", "Ingresa tu contraseña actual");
            return;
        }

        setLoading(true);
        try {
            const credential = EmailAuthProvider.credential(user.email, currentPassword);
            await reauthenticateWithCredential(auth.currentUser!, credential);
            setStep(step === 'reauth' && newEmail !== user.email ? 'updateEmail' : 'updatePassword');
        } catch (error: any) {
            Alert.alert("Error", "Contraseña incorrecta");
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateEmail = async () => {
        if (!newEmail || newEmail === user.email) {
            Alert.alert("Error", "Ingresa un nuevo correo válido");
            return;
        }

        setLoading(true);
        try {
            await updateEmail(auth.currentUser!, newEmail);
            Alert.alert("Éxito", "Correo actualizado correctamente");
            onClose();
        } catch (error: any) {
            if (error.code === 'auth/requires-recent-login') {
                setStep('reauth');
            } else {
                Alert.alert("Error", error.message);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleUpdatePassword = async () => {
        if (newPassword.length < 6) {
            Alert.alert("Error", "La contraseña debe tener al menos 6 caracteres");
            return;
        }
        if (newPassword !== confirmPassword) {
            Alert.alert("Error", "Las contraseñas no coinciden");
            return;
        }

        setLoading(true);
        try {
            await updatePassword(auth.currentUser!, newPassword);
            Alert.alert("Éxito", "Contraseña actualizada correctamente");
            onClose();
        } catch (error: any) {
            if (error.code === 'auth/requires-recent-login') {
                setStep('reauth');
            } else {
                Alert.alert("Error", error.message);
            }
        } finally {
            setLoading(false);
        }
    };

    const renderContent = () => {
        if (step === 'selection') {
            return (
                <View className="space-y-4 pt-2">
                    <TouchableOpacity
                        onPress={() => setStep('updateEmail')}
                        className="flex-row items-center justify-between p-4 rounded-2xl"
                        style={{ backgroundColor: colors.surfaceHover }}
                    >
                        <View className="flex-row items-center">
                            <Mail size={20} color={colors.textPrimary} />
                            <Text style={{ color: colors.textPrimary }} className="ml-3 font-medium">Cambiar Email</Text>
                        </View>
                        <ChevronRight size={16} color={colors.textMuted} />
                    </TouchableOpacity>

                    {!isSocialLogin && (
                        <TouchableOpacity
                            onPress={() => setStep('updatePassword')}
                            className="flex-row items-center justify-between p-4 rounded-2xl"
                            style={{ backgroundColor: colors.surfaceHover }}
                        >
                            <View className="flex-row items-center">
                                <Lock size={20} color={colors.textPrimary} />
                                <Text style={{ color: colors.textPrimary }} className="ml-3 font-medium">Cambiar Contraseña</Text>
                            </View>
                            <ChevronRight size={16} color={colors.textMuted} />
                        </TouchableOpacity>
                    )}

                    {isSocialLogin && (
                        <View className="bg-blue-500/10 p-5 rounded-2xl flex-row items-center mt-8">
                            <AlertCircle size={22} color="#3B82F6" />
                            <Text className="text-blue-500 text-xs ml-3 flex-1 leading-5">
                                Tu cuenta está vinculada con {providerId === 'apple.com' ? 'Apple' : 'Google'}. Los cambios de contraseña se gestionan desde sus plataformas.
                            </Text>
                        </View>
                    )}
                </View>
            );
        }

        if (step === 'reauth') {
            return (
                <View className="space-y-5 pt-2">
                    <Text style={{ color: colors.textMuted }} className="text-sm px-1">
                        Por seguridad, ingresa tu contraseña actual para continuar.
                    </Text>
                    <TextInput
                        secureTextEntry
                        placeholder="Contraseña actual"
                        placeholderTextColor={colors.textMuted}
                        value={currentPassword}
                        onChangeText={setCurrentPassword}
                        style={{ backgroundColor: colors.surfaceHover, color: colors.textPrimary }}
                        className="p-4 rounded-2xl"
                    />
                    <TouchableOpacity 
                        onPress={handleReauthenticate}
                        style={{ backgroundColor: isDark ? '#FFFFFF' : '#000000' }}
                        className="py-4 rounded-2xl items-center mt-6 shadow-sm"
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} /> : <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-bold">Verificar</Text>}
                    </TouchableOpacity>
                </View>
            );
        }

        if (step === 'updateEmail') {
            return (
                <View className="space-y-5 pt-2">
                    <TextInput
                        placeholder="Nuevo Email"
                        placeholderTextColor={colors.textMuted}
                        value={newEmail}
                        onChangeText={setNewEmail}
                        autoCapitalize="none"
                        keyboardType="email-address"
                        style={{ backgroundColor: colors.surfaceHover, color: colors.textPrimary }}
                        className="p-4 rounded-2xl"
                    />
                    <TouchableOpacity 
                        onPress={handleUpdateEmail}
                        style={{ backgroundColor: isDark ? '#FFFFFF' : '#000000' }}
                        className="py-4 rounded-2xl items-center mt-6 shadow-sm"
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} /> : <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-bold">Actualizar Email</Text>}
                    </TouchableOpacity>
                </View>
            );
        }

        if (step === 'updatePassword') {
            return (
                <View className="space-y-4 pt-2">
                    <TextInput
                        secureTextEntry
                        placeholder="Nueva Contraseña"
                        placeholderTextColor={colors.textMuted}
                        value={newPassword}
                        onChangeText={setNewPassword}
                        style={{ backgroundColor: colors.surfaceHover, color: colors.textPrimary }}
                        className="p-4 rounded-2xl"
                    />
                    <TextInput
                        secureTextEntry
                        placeholder="Confirmar Nueva Contraseña"
                        placeholderTextColor={colors.textMuted}
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        style={{ backgroundColor: colors.surfaceHover, color: colors.textPrimary }}
                        className="p-4 rounded-2xl mt-2"
                    />
                    <TouchableOpacity
                        onPress={handleUpdatePassword}
                        style={{ backgroundColor: isDark ? '#FFFFFF' : '#000000' }}
                        className="py-4 rounded-2xl items-center mt-8 shadow-sm"
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} /> : <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-bold">Actualizar Contraseña</Text>}
                    </TouchableOpacity>
                </View>
            );
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Seguridad de Cuenta">
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                className="px-6 pt-2 pb-20"
            >
                {step !== 'selection' && (
                    <TouchableOpacity onPress={() => setStep('selection')} className="mb-4 flex-row items-center">
                        <Text style={{ color: colors.textMuted }} className="text-sm font-medium">← Volver</Text>
                    </TouchableOpacity>
                )}
                <View className="mt-0">
                    {renderContent()}
                </View>
                <View style={{ height: 40 }} />
            </KeyboardAvoidingView>
        </Modal>
    );
}
