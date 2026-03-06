import { useEffect } from 'react';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { persistQueryClient } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';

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

import { ThemeProvider, DarkTheme } from '@react-navigation/native';

export default function RootLayout() {
    const [loaded] = useFonts({
        // Add your custom fonts here
    });

    useEffect(() => {
        if (loaded) {
            // Avoid crash if splash screen is already hidden or not registered
            SplashScreen.hideAsync().catch(() => {
                /* Ignore errors if splash screen is not registered */
            });
            persistQueryClient({
                queryClient,
                persister: asyncStoragePersister,
            });
        }
    }, [loaded]);

    if (!loaded) {
        return null;
    }

    return (
        <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#1A1A1A' }}>
            <ThemeProvider value={DarkTheme}>
                <QueryClientProvider client={queryClient}>
                    <Stack screenOptions={{ headerShown: false }}>
                        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                        <Stack.Screen name="+not-found" />
                    </Stack>
                </QueryClientProvider>
            </ThemeProvider>
        </GestureHandlerRootView>
    );
}
