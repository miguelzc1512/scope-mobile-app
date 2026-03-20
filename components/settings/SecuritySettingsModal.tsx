import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Modal } from '../ui/Modal';
import { useTheme } from '../../context/ThemeContext';
import { useAppStore } from '../../store/appStore';
import { auth } from '../../services/firebase/firebase';
import {
    verifyBeforeUpdateEmail,
    updatePassword,
    reauthenticateWithCredential,
    linkWithCredential,
    EmailAuthProvider,
    GoogleAuthProvider,
    OAuthProvider
} from 'firebase/auth';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Google from 'expo-auth-session/providers/google';
import { Lock, Mail, ChevronRight, AlertCircle, Smartphone, Plus, Globe, Shield } from 'lucide-react-native';

interface SecuritySettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function SecuritySettingsModal({ isOpen, onClose }: SecuritySettingsModalProps) {
    const { colors, isDark } = useTheme();
    const { user } = useAppStore();
    const [step, setStep] = useState<'selection' | 'reauth' | 'updateEmail' | 'updatePassword' | 'linkEmail'>('selection');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newEmail, setNewEmail] = useState(user?.email || '');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    // Google Auth Hook for Linking
    const [request, response, promptAsync] = Google.useAuthRequest({
        iosClientId: '347300718158-3i3c01qimdaash2qjkicioa3jtpd5r9l.apps.googleusercontent.com',
        androidClientId: '347300718158-eluhkafu1qnernj55478v9fn2fs3q0kb.apps.googleusercontent.com',
        webClientId: '347300718158-eluhkafu1qnernj55478v9fn2fs3q0kb.apps.googleusercontent.com',
    });

    React.useEffect(() => {
        if (response?.type === 'success') {
            const { id_token } = response.params;
            const credential = GoogleAuthProvider.credential(id_token);
            setLoading(true);
            linkWithCredential(auth.currentUser!, credential)
                .then(() => {
                    Alert.alert("Éxito", "Cuenta de Google vinculada correctamente");
                })
                .catch(error => {
                    if (error.code === 'auth/credential-already-in-use') {
                        Alert.alert("Error", "Esta cuenta de Google ya está vinculada a otro usuario.");
                    } else {
                        Alert.alert("Error Google", error.message);
                    }
                })
                .finally(() => setLoading(false));
        }
    }, [response]);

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
            // Usamos verifyBeforeUpdateEmail porque Firebase requiere verificación previa 
            // cuando la protección de enumeración de correo está activada (Error 400 operation-not-allowed).
            await verifyBeforeUpdateEmail(auth.currentUser!, newEmail);
            Alert.alert(
                "Verificación Enviada", 
                "Se ha enviado un correo a " + newEmail + ". Por favor, haz clic en el enlace del correo para completar el cambio."
            );
            onClose();
        } catch (error: any) {
            if (error.code === 'auth/requires-recent-login') {
                setStep('reauth');
            } else if (error.code === 'auth/email-already-in-use') {
                Alert.alert("Error", "Este correo ya está siendo usado por otra cuenta. Si es tu cuenta anterior, intenta entrar con ella y vincular Apple desde ahí.");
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

    const handleLinkApple = async () => {
        setLoading(true);
        try {
            const nonce = Math.random().toString(36).substring(2, 10);
            const hashedNonce = await Crypto.digestStringAsync(
                Crypto.CryptoDigestAlgorithm.SHA256,
                nonce
            );

            const appleCredential = await AppleAuthentication.signInAsync({
                requestedScopes: [
                    AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
                    AppleAuthentication.AppleAuthenticationScope.EMAIL,
                ],
                nonce: hashedNonce,
            });

            const { identityToken } = appleCredential;
            if (identityToken) {
                const provider = new OAuthProvider('apple.com');
                const credential = provider.credential({
                    idToken: identityToken,
                    rawNonce: nonce,
                });
                await linkWithCredential(auth.currentUser!, credential);
                Alert.alert("Éxito", "Cuenta de Apple vinculada correctamente");
            }
        } catch (error: any) {
            if (error.code === 'auth/credential-already-in-use') {
                Alert.alert("Error", "Esta cuenta de Apple ya está vinculada a otro usuario.");
            } else if (error.code !== 'ERR_CANCELED') {
                Alert.alert("Error", error.message);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleLinkGoogle = async () => {
        setLoading(true);
        try {
            const result = await promptAsync();
            if (result.type !== 'success') {
                setLoading(false);
            }
        } catch (error: any) {
            Alert.alert("Error", error.message);
            setLoading(false);
        }
    };

    const handleLinkEmail = async () => {
        if (!newPassword || newPassword.length < 6) {
            Alert.alert("Error", "La contraseña debe tener al menos 6 caracteres");
            return;
        }

        setLoading(true);
        try {
            const credential = EmailAuthProvider.credential(user.email, newPassword);
            await linkWithCredential(auth.currentUser!, credential);
            Alert.alert("Éxito", "Email y contraseña vinculados correctamente");
            setStep('selection');
            setNewPassword('');
        } catch (error: any) {
            if (error.code === 'auth/credential-already-in-use') {
                Alert.alert("Error", "Este email ya está en uso por otra cuenta.");
            } else {
                Alert.alert("Error", error.message);
            }
        } finally {
            setLoading(false);
        }
    };

    const isAppleLinked = user?.providerData.some((p: any) => p.providerId === 'apple.com');
    const isGoogleLinked = user?.providerData.some((p: any) => p.providerId === 'google.com');
    const isEmailLinked = user?.providerData.some((p: any) => p.providerId === 'password');

    const renderContent = () => {
        if (step === 'selection') {
            return (
                <>
                    <View className="pt-2 mb-2">
                        <Text style={{ color: colors.textMuted }} className="text-[10px] uppercase font-bold tracking-widest px-1 mb-3">
                            Proveedores Vinculados
                        </Text>
                        
                        {/* Apple Linking */}
                        <TouchableOpacity
                            onPress={!isAppleLinked ? handleLinkApple : undefined}
                            disabled={loading || isAppleLinked}
                            className="flex-row items-center justify-between p-4 rounded-2xl mb-3"
                            style={{ backgroundColor: colors.surfaceHover, opacity: loading ? 0.6 : 1 }}
                        >
                            <View className="flex-row items-center">
                                <Smartphone size={20} color={isAppleLinked ? '#10B981' : colors.textPrimary} />
                                <View className="ml-3">
                                    <Text style={{ color: colors.textPrimary }} className="font-medium">Apple ID</Text>
                                    <Text style={{ color: isAppleLinked ? '#10B981' : colors.textMuted }} className="text-[10px]">
                                        {isAppleLinked ? 'Vinculado' : 'No vinculado'}
                                    </Text>
                                </View>
                            </View>
                            {!isAppleLinked && <Plus size={16} color={colors.textMuted} />}
                        </TouchableOpacity>

                        {/* Google Linking */}
                        <TouchableOpacity
                            onPress={!isGoogleLinked ? handleLinkGoogle : undefined}
                            disabled={loading || isGoogleLinked}
                            className="flex-row items-center justify-between p-4 rounded-2xl mb-3"
                            style={{ backgroundColor: colors.surfaceHover, opacity: loading ? 0.6 : 1 }}
                        >
                            <View className="flex-row items-center">
                                <Globe size={20} color={isGoogleLinked ? '#4285F4' : colors.textPrimary} />
                                <View className="ml-3">
                                    <Text style={{ color: colors.textPrimary }} className="font-medium">Google</Text>
                                    <Text style={{ color: isGoogleLinked ? '#10B981' : colors.textMuted }} className="text-[10px]">
                                        {isGoogleLinked ? 'Vinculado' : 'No vinculado'}
                                    </Text>
                                </View>
                            </View>
                            {!isGoogleLinked && <Plus size={16} color={colors.textMuted} />}
                        </TouchableOpacity>

                        {/* Email/Password Linking (for Social-only accounts) */}
                        {!isEmailLinked && (
                            <TouchableOpacity
                                onPress={() => setStep('linkEmail')}
                                disabled={loading}
                                className="flex-row items-center justify-between p-4 rounded-2xl"
                                style={{ backgroundColor: colors.surfaceHover, opacity: loading ? 0.6 : 1 }}
                            >
                                <View className="flex-row items-center">
                                    <Shield size={20} color={colors.textPrimary} />
                                    <View className="ml-3">
                                        <Text style={{ color: colors.textPrimary }} className="font-medium">Contraseña Maestras</Text>
                                        <Text style={{ color: colors.textMuted }} className="text-[10px]">
                                            Añade una contraseña a tu cuenta social
                                        </Text>
                                    </View>
                                </View>
                                <Plus size={16} color={colors.textMuted} />
                            </TouchableOpacity>
                        )}
                    </View>

                    <Text style={{ color: colors.textMuted }} className="text-[10px] uppercase font-bold tracking-widest px-1 mb-3 pt-4">
                        Ajustes de Cuenta
                    </Text>
                    
                    <View className="space-y-4">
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
                    </View>

                    {isSocialLogin && (
                        <View className="bg-blue-500/10 p-5 rounded-2xl flex-row items-center mt-8">
                            <AlertCircle size={22} color="#3B82F6" />
                            <Text className="text-blue-500 text-xs ml-3 flex-1 leading-5">
                                Tu cuenta está vinculada con {providerId === 'apple.com' ? 'Apple' : 'Google'}. Los cambios de contraseña se gestionan desde sus plataformas.
                            </Text>
                        </View>
                    )}
                </>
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

        if (step === 'linkEmail') {
            return (
                <View className="space-y-4 pt-2">
                    <View className="bg-blue-500/10 p-4 rounded-2xl flex-row items-center mb-4">
                        <AlertCircle size={20} color="#3B82F6" />
                        <Text className="text-blue-500 text-[11px] ml-3 flex-1 leading-4">
                            Crea una contraseña para poder entrar con tu correo ({user?.email}) en otros dispositivos que no tengan Apple/Google.
                        </Text>
                    </View>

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
                        onPress={handleLinkEmail}
                        style={{ backgroundColor: isDark ? '#FFFFFF' : '#000000' }}
                        className="py-4 rounded-2xl items-center mt-8 shadow-sm"
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} /> : <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-bold">Vincular Email</Text>}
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
