import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { persistQueryClient } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { auth } from '../services/firebase/firebase';
import { onAuthStateChanged } from 'firebase/auth';

// Silence non-critical Reanimated strict-mode warnings
configureReanimatedLogger({ level: ReanimatedLogLevel.warn, strict: false });

// Import NativeWind CSS
import '../global.css';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            gcTime: 1000 * 60 * 60 * 24, // 24 hours of cache
            staleTime: 1000 * 60 * 5,    // 5 minutes
        },
    },
});

const asyncStoragePersister = createAsyncStoragePersister({
    storage: AsyncStorage,
});

import { useAppStore } from '../store/appStore';
import AuthScreen from './auth';
import OnboardingScreen from './onboarding';
import { SubscriptionPlanModal } from '../components/settings/SubscriptionPlanModal';
import { NotificationService } from '../services/notifications/NotificationService';
import { SubscriptionService } from '../services/purchases/SubscriptionService';

/** Inner layout that consumes the theme context and auth state */
function ThemedLayout() {
    const { isDark, activeTheme } = useTheme();
    const isAuthenticated = useAppStore(state => state.isAuthenticated);
    const isOnboardingCompleted = useAppStore(state => state.isOnboardingCompleted);
    const isWelcomeOverlayVisible = useAppStore(state => state.isWelcomeOverlayVisible);
    const { isSubscriptionModalOpen, setSubscriptionModalOpen } = useAppStore();

    return (
        <View style={{ flex: 1 }} className={activeTheme === 'dark' ? 'dark' : ''}>
            <NavigationThemeProvider value={activeTheme === 'dark' ? DarkTheme : DefaultTheme}>
                <QueryClientProvider client={queryClient}>
                    {/* Stack always renders so NavigationContainer is always available */}
                    <Stack screenOptions={{ headerShown: false }}>
                        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                        <Stack.Screen name="groups/[id]" options={{ presentation: 'modal' }} />
                        <Stack.Screen name="+not-found" />
                    </Stack>

                    <SubscriptionPlanModal
                        isOpen={isSubscriptionModalOpen}
                        onClose={() => setSubscriptionModalOpen(false)}
                    />

                    {/* Auth overlay — shown when not logged in */}
                    {!isAuthenticated && (
                        <View style={{ position: 'absolute', inset: 0 }}>
                            <AuthScreen />
                        </View>
                    )}

                    {/* Onboarding overlay — shown after login but before onboarding done */}
                    {isAuthenticated && (!isOnboardingCompleted || isWelcomeOverlayVisible) && (
                        <View style={{ position: 'absolute', inset: 0 }}>
                            <OnboardingScreen />
                        </View>
                    )}
                </QueryClientProvider>
            </NavigationThemeProvider>
        </View>
    );
}

export default function RootLayout() {
    const [loaded] = useFonts({
        // Add your custom fonts here
    });

    const hasHydrated = useAppStore(state => state.hasHydrated);
    const setUser = useAppStore(state => state.setUser);
    const syncData = useAppStore(state => state.syncData);

    const isSubscribedToRevenueCat = React.useRef(false);

    useEffect(() => {
        let syncUnsubscribe: (() => void) | null = null;
        
        // Initialize RevenueCat
        SubscriptionService.initialize();

        // Add real-time RevenueCat listener (only once)
        if (!isSubscribedToRevenueCat.current) {
            SubscriptionService.addCustomerInfoUpdateListener((customerInfo) => {
                console.log('✅ RevenueCat CustomerInfo updated in real-time');
                useAppStore.getState().refreshSubscription(customerInfo);
            });
            isSubscribedToRevenueCat.current = true;
        }

        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            setUser(user);
            if (user) {
                syncUnsubscribe = await syncData(user.uid);
                // Register for push notifications
                NotificationService.registerForPushNotificationsAsync(user.uid);
                // Sync RevenueCat user and refresh status
                await SubscriptionService.identify(user.uid);
                useAppStore.getState().refreshSubscription();
            } else {
                if (syncUnsubscribe) syncUnsubscribe();
                syncUnsubscribe = null;
            }
        });

        if (loaded && hasHydrated) {
            SplashScreen.hideAsync().catch(() => { });
            persistQueryClient({
                queryClient,
                persister: asyncStoragePersister,
            });
        }

        return () => {
            unsubscribe();
            if (syncUnsubscribe) syncUnsubscribe();
        };
    }, [loaded, hasHydrated, setUser, syncData]);

    if (!loaded || !hasHydrated) return null;

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaProvider>
                <ThemeProvider>
                    <ThemedLayout />
                </ThemeProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}

