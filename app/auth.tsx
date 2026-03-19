import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, Platform, Dimensions, Linking } from 'react-native';
import { MotiView, AnimatePresence } from 'moti';
import { useTheme } from '../context/ThemeContext';
import { useAppStore } from '../store/appStore';
import { Mail, Eye, EyeOff } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { auth } from '../services/firebase/firebase';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    OAuthProvider,
    signInWithCredential,
    sendPasswordResetEmail
} from 'firebase/auth';
import { Alert, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import * as Google from 'expo-auth-session/providers/google';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import * as AuthSession from 'expo-auth-session';

WebBrowser.maybeCompleteAuthSession();

const AppleLogo = ({ color }: { color: string }) => (
    <Svg width="22" height="22" viewBox="0 0 384 512">
        <Path
            fill={color}
            d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-54.5-92-54.5-92zM216.5 95.3c23.2-25.8 23.2-59.4 17.5-81.8-23.5 1-46.5 15.4-61.6 40-14.1 22.2-14.1 48.7-8.3 75.6 25.8 4.2 40.6-19.1 52.4-33.8z"
        />
    </Svg>
);

const GoogleLogo = () => (
    <Svg width="20" height="20" viewBox="0 0 48 48">
        <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
);

const MailLogo = ({ color }: { color: string }) => (
    <Svg width="20" height="20" viewBox="0 0 24 24">
        <Path fill={color} d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
    </Svg>
);

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface EmailAuthModalProps {
    isOpen: boolean;
    onClose: () => void;
    colors: any;
    isDark: boolean;
}

function EmailAuthModal({ isOpen, onClose, colors, isDark }: EmailAuthModalProps) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [isSignUp, setIsSignUp] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async () => {
        if (!email || !password) {
            Alert.alert("Error", "Por favor completa todos los campos");
            return;
        }

        setLoading(true);
        try {
            if (isSignUp) {
                await createUserWithEmailAndPassword(auth, email, password);
            } else {
                await signInWithEmailAndPassword(auth, email, password);
            }
            onClose();
        } catch (error: any) {
            let message = "Ocurrió un error. Intenta de nuevo.";
            if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
                message = "Credenciales incorrectas.";
            } else if (error.code === 'auth/email-already-in-use') {
                message = "Este correo ya está registrado.";
            } else if (error.code === 'auth/weak-password') {
                message = "La contraseña debe tener al menos 6 caracteres.";
            }
            Alert.alert("Error", message);
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = async () => {
        if (!email) {
            Alert.alert("Error", "Ingresa tu email para resetear la contraseña");
            return;
        }
        try {
            await sendPasswordResetEmail(auth, email);
            Alert.alert("Success", "Password reset email sent!");
        } catch (error: any) {
            Alert.alert("Error", "Could not send recovery email");
        }
    };

    return (
        <Modal visible={isOpen} animationType="slide" transparent>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                className="flex-1 justify-end"
            >
                <View
                    style={{ backgroundColor: isDark ? '#171717' : '#ffffff' }}
                    className="p-8 rounded-t-[40px] shadow-2xl border-t border-zinc-800/50"
                >
                    <View className="flex-row justify-between items-center mb-6">
                        <Text style={{ color: colors.textPrimary }} className="text-2xl font-bold">
                            {isSignUp ? 'Create Account' : 'Welcome Back'}
                        </Text>
                        <TouchableOpacity onPress={onClose} className="p-2">
                            <Text style={{ color: colors.textMuted }} className="text-lg">Close</Text>
                        </TouchableOpacity>
                    </View>

                    <View className="space-y-4 mb-6">
                        <View>
                            <Text style={{ color: colors.textMuted }} className="text-xs font-bold uppercase mb-2 ml-1">Email</Text>
                            <TextInput
                                value={email}
                                onChangeText={setEmail}
                                placeholder="name@example.com"
                                placeholderTextColor="#71717a"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                style={{ backgroundColor: isDark ? '#262626' : '#f4f4f5', color: colors.textPrimary }}
                                className="p-4 rounded-xl text-base"
                            />
                        </View>

                        <View className="mt-4">
                            <Text style={{ color: colors.textMuted }} className="text-xs font-bold uppercase mb-2 ml-1">Password</Text>
                            <View 
                                style={{ backgroundColor: isDark ? '#262626' : '#f4f4f5' }}
                                className="rounded-xl flex-row items-center pr-4"
                            >
                                <TextInput
                                    value={password}
                                    onChangeText={setPassword}
                                    placeholder="••••••••"
                                    placeholderTextColor="#71717a"
                                    secureTextEntry={!showPassword}
                                    style={{ color: colors.textPrimary }}
                                    className="p-4 rounded-xl text-base flex-1"
                                />
                                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                    {showPassword ? (
                                        <EyeOff size={20} color={colors.textMuted} />
                                    ) : (
                                        <Eye size={20} color={colors.textMuted} />
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>

                    {!isSignUp && (
                        <TouchableOpacity onPress={handleForgotPassword} className="mb-6">
                            <Text style={{ color: isDark ? '#ffffff' : '#000000' }} className="text-sm font-medium">Forgot password?</Text>
                        </TouchableOpacity>
                    )}

                    <TouchableOpacity
                        onPress={handleSubmit}
                        disabled={loading}
                        style={{ backgroundColor: isDark ? '#ffffff' : '#000000' }}
                        className="w-full py-4 rounded-2xl flex-row items-center justify-center shadow-lg"
                    >
                        {loading ? (
                            <ActivityIndicator color={isDark ? '#000000' : '#ffffff'} />
                        ) : (
                            <Text style={{ color: isDark ? '#000000' : '#ffffff' }} className="font-bold text-lg">
                                {isSignUp ? 'Sign Up' : 'Sign In'}
                            </Text>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => setIsSignUp(!isSignUp)}
                        className="mt-6 py-2"
                    >
                        <Text style={{ color: colors.textMuted, lineHeight: 24 }} className="text-center text-sm">
                            {isSignUp ? "Already have an account? " : "Don't have an account? "}
                            <Text 
                                style={{ color: isDark ? '#ffffff' : '#000000' }}
                                className="font-bold"
                            >
                                {isSignUp ? 'Login' : 'Sign Up'}
                            </Text>
                        </Text>
                    </TouchableOpacity>

                    <View className="mt-8">
                        <Text 
                            style={{ color: colors.textMuted }} 
                            className="text-[10px] leading-4 text-center px-2"
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            By continuing, you agree to our <Text className="font-bold" onPress={() => Linking.openURL('https://scope-finance.com/terms')}>Terms</Text> and <Text className="font-bold" onPress={() => Linking.openURL('https://scope-finance.com/privacy')}>Privacy Policy</Text>.
                        </Text>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

export default function AuthScreen() {
    const { colors, isDark } = useTheme();
    const [showMethods, setShowMethods] = useState(false);
    const [loading, setLoading] = useState(false);
    const [emailModalOpen, setEmailModalOpen] = useState(false);

    // URL para redirección (Forzamos el uso del proxy de Expo para Google en desarrollo)
    const redirectUri = AuthSession.makeRedirectUri({
        scheme: 'scope-mobile',
        path: 'auth',
    });

    // En Expo Go, Google requiere una URL HTTPS. Si detecta la IP local, usamos el proxy oficial.
    const finalRedirectUri = redirectUri.startsWith('exp://')
        ? 'https://auth.expo.io/@miguelzc1512/scope-mobile'
        : redirectUri;

    console.log("Redirect URI final para Google:", finalRedirectUri);

    // Google Auth Hook
    const [request, response, promptAsync] = Google.useAuthRequest({
        iosClientId: '347300718158-eluhkafu1qnernj55478v9fn2fs3q0kb.apps.googleusercontent.com',
        androidClientId: '347300718158-eluhkafu1qnernj55478v9fn2fs3q0kb.apps.googleusercontent.com',
        webClientId: '347300718158-eluhkafu1qnernj55478v9fn2fs3q0kb.apps.googleusercontent.com',
        redirectUri: finalRedirectUri,
    });

    useEffect(() => {
        if (response?.type === 'success') {
            const { id_token } = response.params;
            const credential = GoogleAuthProvider.credential(id_token);
            setLoading(true);
            signInWithCredential(auth, credential)
                .catch(error => {
                    Alert.alert("Error Google", error.message);
                })
                .finally(() => setLoading(false));
        }
    }, [response]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setShowMethods(true);
        }, 1500);
        return () => clearTimeout(timer);
    }, []);

    const handleLogin = async (method: string) => {
        Haptics.selectionAsync();

        if (method === 'email') {
            setEmailModalOpen(true);
            return;
        }

        setLoading(true);
        try {
            if (method === 'apple') {
                if (Platform.OS !== 'ios') {
                    Alert.alert("Error", "Apple Sign In solo está disponible en iOS");
                    setLoading(false);
                    return;
                }

                // Generar nonce para seguridad (requerido por Firebase + Apple)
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
                    await signInWithCredential(auth, credential);
                }
            } else if (method === 'google') {
                const result = await promptAsync();
                if (result.type !== 'success') {
                    console.log("Google redirect URI used:", finalRedirectUri);
                    // If using Expo Go, this usually requires whitelisting https://auth.expo.io/@...
                }
            }
        } catch (error: any) {
            if (error.code === 'ERR_CANCELED') {
                // El usuario canceló
            } else {
                Alert.alert("Error", error.message);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={{ backgroundColor: colors.background }} className="flex-1 items-center justify-center">
            <LinearGradient
                colors={isDark ? ['#000000', '#1a1a1a'] : ['#ffffff', '#f0f0f0']}
                className="absolute inset-0"
            />

            <View className="items-center justify-center w-full">
                <MotiView
                    from={{ opacity: 0, scale: 0.8, translateY: 0 }}
                    animate={{
                        opacity: 1,
                        scale: 1,
                        translateY: showMethods ? -SCREEN_HEIGHT * 0.2 : 0
                    }}
                    transition={{
                        type: 'timing',
                        duration: 1000,
                        translateY: {
                            type: 'spring',
                            damping: 15,
                        }
                    }}
                    className="items-center"
                >
                    <Image
                        source={require('../assets/icon.png')}
                        style={{ width: 120, height: 120, borderRadius: 24 }}
                    />
                    <MotiView
                        from={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 500 }}
                    >
                        <Text style={{ color: colors.textPrimary }} className="text-4xl font-black mt-4 tracking-tighter">Scope</Text>
                    </MotiView>
                </MotiView>

                <AnimatePresence>
                    {showMethods && (
                        <MotiView
                            from={{ opacity: 0, translateY: 50 }}
                            animate={{ opacity: 1, translateY: 0 }}
                            exit={{ opacity: 0, translateY: 50 }}
                            transition={{ type: 'timing', duration: 800, delay: 200 }}
                            className="w-full px-8 absolute top-[130%]"
                        >
                            <Text style={{ color: colors.textMuted }} className="text-center text-xs font-bold uppercase tracking-[3px] mb-8">Continuar con</Text>

                            <TouchableOpacity
                                onPress={() => handleLogin('apple')}
                                disabled={loading}
                                className="bg-black w-full py-4 rounded-2xl flex-row items-center justify-center mb-4 shadow-sm"
                            >
                                <AppleLogo color="white" />
                                <Text className="text-white font-bold ml-3 text-base">Continue with Apple</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => handleLogin('google')}
                                disabled={loading}
                                style={{ backgroundColor: '#ffffff', borderColor: '#e5e5e5', borderWidth: 1 }}
                                className="w-full py-4 rounded-2xl flex-row items-center justify-center mb-4 shadow-sm border border-zinc-200"
                            >
                                <GoogleLogo />
                                <Text className="text-zinc-800 font-bold ml-3 text-base">Continue with Google</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => handleLogin('email')}
                                disabled={loading}
                                style={{ backgroundColor: isDark ? '#ffffff' : '#000000' }}
                                className="w-full py-4 rounded-2xl flex-row items-center justify-center shadow-sm"
                            >
                                {loading ? (
                                    <ActivityIndicator color={isDark ? '#000000' : '#ffffff'} />
                                ) : (
                                    <>
                                        <MailLogo color={isDark ? '#000000' : '#ffffff'} />
                                        <Text style={{ color: isDark ? '#000000' : '#ffffff' }} className="font-bold ml-3 text-base">Continue with Email</Text>
                                    </>
                                )}
                            </TouchableOpacity>

                            <View className="mt-8">
                                <Text 
                                    style={{ color: colors.textMuted }} 
                                    className="text-[10px] leading-4 text-center px-4"
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                >
                                    By continuing, you agree to our <Text className="font-bold" onPress={() => Linking.openURL('https://scope-finance.com/terms')}>Terms</Text> and <Text className="font-bold" onPress={() => Linking.openURL('https://scope-finance.com/privacy')}>Privacy Policy</Text>.
                                </Text>
                            </View>
                        </MotiView>
                    )}
                </AnimatePresence>

                <EmailAuthModal
                    isOpen={emailModalOpen}
                    onClose={() => setEmailModalOpen(false)}
                    colors={colors}
                    isDark={isDark}
                />
            </View>
        </View>
    );
}
