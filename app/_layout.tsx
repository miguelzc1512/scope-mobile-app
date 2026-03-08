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

/** Inner layout that consumes the theme context */
function ThemedLayout() {
    const { isDark } = useTheme();

    return (
        <View style={{ flex: 1 }} className={isDark ? 'dark' : ''}>
            <NavigationThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
                <QueryClientProvider client={queryClient}>
                    <Stack screenOptions={{ headerShown: false }}>
                        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                        <Stack.Screen name="groups/[id]" options={{ presentation: 'modal' }} />
                        <Stack.Screen name="+not-found" />
                    </Stack>
                </QueryClientProvider>
            </NavigationThemeProvider>
        </View>
    );
}

export default function RootLayout() {
    const [loaded] = useFonts({
        // Add your custom fonts here
    });

    useEffect(() => {
        if (loaded) {
            SplashScreen.hideAsync().catch(() => { });
            persistQueryClient({
                queryClient,
                persister: asyncStoragePersister,
            });
        }
    }, [loaded]);

    if (!loaded) return null;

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

