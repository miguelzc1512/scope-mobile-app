import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useTheme } from '../../context/ThemeContext';

export default function TabLayout() {
    const { colors, isDark } = useTheme();

    return (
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
    );
}

