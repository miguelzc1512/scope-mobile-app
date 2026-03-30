import React from 'react';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useSegments } from 'expo-router';
import { View, Dimensions, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useAppStore } from '../../store/appStore';
import { GuidePulse } from '../../components/ui/GuidePulse';

export default function TabLayout() {
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const { guideStep, setGuideStep, skipTutorial } = useAppStore();
    const segments = useSegments();

    // Detect when user moves to tabs to advance the guide
    React.useEffect(() => {
        if (guideStep === 'nav_cards' && segments.includes('cards')) {
            setGuideStep('add_card');
        } else if (guideStep === 'nav_calendar' && segments.includes('calendar')) {
            setGuideStep('nav_planner');
        } else if (guideStep === 'nav_planner' && segments.includes('planner')) {
            setGuideStep('nav_hub');
        } else if (guideStep === 'nav_hub' && segments.includes('hub')) {
            setGuideStep(null);
        }
    }, [segments, guideStep]);

    return (
        <View style={{ flex: 1 }}>
            <NativeTabs
                tintColor={colors.textPrimary}
                backgroundColor="transparent"
                iconColor={{
                    default: colors.textMuted,
                    selected: colors.textPrimary,
                }}
                labelStyle={{
                    default: {
                        color: colors.textMuted,
                    },
                    selected: {
                        color: colors.textPrimary,
                    },
                }}
            >
                <NativeTabs.Trigger
                    name="index"
                    options={{
                        title: 'Dashboard',
                        icon: { sf: 'house' },
                        selectedIcon: { sf: 'house.fill' },
                    }}
                />
                <NativeTabs.Trigger
                    name="cards"
                    options={{
                        title: 'Cards',
                        icon: { sf: 'creditcard' },
                        selectedIcon: { sf: 'creditcard.fill' },
                    }}
                />
                <NativeTabs.Trigger
                    name="calendar"
                    options={{
                        title: 'Calendar',
                        icon: { sf: 'calendar' },
                        selectedIcon: { sf: 'calendar' },
                    }}
                />
                <NativeTabs.Trigger
                    name="hub"
                    options={{
                        title: 'The Hub',
                        icon: { sf: 'person.2' },
                        selectedIcon: { sf: 'person.2.fill' },
                    }}
                />
                <NativeTabs.Trigger
                    name="planner"
                    options={{
                        title: 'Planner',
                        icon: { sf: 'chart.line.uptrend.xyaxis' },
                        selectedIcon: { sf: 'chart.line.uptrend.xyaxis' },
                    }}
                />
            </NativeTabs>

            <GuidePulse
                visible={guideStep === 'nav_cards'}
                message="Ahora exploremos tus tarjetas"
                position={{
                    bottom: insets.bottom + 6,
                    left: (Dimensions.get('window').width / 5) * 1.65 - 20
                }}
                messageOffset={{ x: 10, y: -110 }}
                onSkip={skipTutorial}
            />

            <GuidePulse
                visible={guideStep === 'nav_calendar'}
                message="Consulta aquí tus días de pago y cuándo gastas más."
                position={{
                    bottom: insets.bottom + 4,
                    left: (Dimensions.get('window').width / 5) * 2.5 - 20
                }}
                messageOffset={{ x: 0, y: -150 }}
                onSkip={skipTutorial}
            />

            <GuidePulse
                visible={guideStep === 'nav_hub'}
                message="Crea grupos, invita amigos y divide gastos fácilmente."
                position={{
                    bottom: insets.bottom + 4,
                    left: (Dimensions.get('window').width / 5) * 3.35 - 20
                }}
                messageOffset={{ x: 0, y: -150 }}
                onSkip={skipTutorial}
            />

            <GuidePulse
                visible={guideStep === 'nav_planner'}
                message="Sana tus deudas y crea metas de ahorro personalizadas."
                position={{
                    bottom: insets.bottom + 4,
                    left: (Dimensions.get('window').width / 5) * 4.2 - 20
                }}
                messageOffset={{ x: -5, y: -150 }}
                onSkip={skipTutorial}
            />
        </View>
    );
}

