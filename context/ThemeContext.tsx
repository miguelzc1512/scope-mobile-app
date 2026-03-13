import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useColorScheme as useNativeWindColorScheme } from 'nativewind';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, ThemeColors } from '../utils/theme';

// ─── Types ───────────────────────────────────────────────────────
export type ThemePreference = 'light' | 'dark' | 'system';
export type ActiveTheme = 'light' | 'dark';

interface ThemeContextValue {
    /** The resolved theme being applied ('light' | 'dark') */
    activeTheme: ActiveTheme;
    /** The user's saved preference ('light' | 'dark' | 'system') */
    preference: ThemePreference;
    /** Update and persist the user's preference */
    setPreference: (pref: ThemePreference) => void;
    /** Ready-to-use color tokens for the active theme */
    colors: ThemeColors;
    /** Whether the active theme is dark */
    isDark: boolean;
}

// ─── Constants ───────────────────────────────────────────────────
const STORAGE_KEY = '@scope/theme-preference';
const DEFAULT_PREFERENCE: ThemePreference = 'system';

// ─── Context ─────────────────────────────────────────────────────
const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

// ─── Provider ────────────────────────────────────────────────────
export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { colorScheme: nwColorScheme, setColorScheme: setNWColorScheme } = useNativeWindColorScheme();
    const systemColorScheme = useColorScheme() ?? 'dark';
    
    const [preference, setPreferenceState] = useState<ThemePreference>(DEFAULT_PREFERENCE);
    const [isLoaded, setIsLoaded] = useState(false);

    // Load saved preference from AsyncStorage on mount
    useEffect(() => {
        const loadPreference = async () => {
            try {
                const saved = await AsyncStorage.getItem(STORAGE_KEY);
                if (saved === 'light' || saved === 'dark' || saved === 'system') {
                    setPreferenceState(saved as ThemePreference);
                }
            } catch (e) {
                console.warn('[ThemeContext] Failed to load theme preference:', e);
            } finally {
                setIsLoaded(true);
            }
        };
        loadPreference();
    }, []);

    // Sync NativeWind with preference
    useEffect(() => {
        if (preference === 'system') {
            setNWColorScheme('system');
        } else {
            setNWColorScheme(preference);
        }
    }, [preference, setNWColorScheme]);

    // Calculate active theme from NativeWind's current state or fallback to system
    const activeTheme: ActiveTheme = useMemo(() => {
        if (preference === 'system') {
            return (nwColorScheme === 'light' || nwColorScheme === 'dark') ? nwColorScheme : systemColorScheme;
        }
        return preference;
    }, [preference, nwColorScheme, systemColorScheme]);

    // Persist preference changes
    const setPreference = useCallback((pref: ThemePreference) => {
        setPreferenceState(pref);
        AsyncStorage.setItem(STORAGE_KEY, pref).catch(() => { });
    }, []);

    const isDark = activeTheme === 'dark';

    const colors = useMemo(() => {
        return activeTheme === 'dark' ? Colors.dark : Colors.light;
    }, [activeTheme]);

    const value = useMemo<ThemeContextValue>(
        () => ({ 
            activeTheme, 
            preference, 
            setPreference, 
            colors, 
            isDark 
        }),
        [activeTheme, preference, setPreference, colors, isDark]
    );

    // Don't render children until we've loaded the saved preference
    // to avoid a flash of the wrong theme
    if (!isLoaded) return null;

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}

// ─── Hook ────────────────────────────────────────────────────────
export function useTheme(): ThemeContextValue {
    const ctx = useContext(ThemeContext);
    if (!ctx) {
        throw new Error('useTheme must be used within a <ThemeProvider>');
    }
    return ctx;
}
