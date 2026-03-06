import { NativeTabs } from 'expo-router/unstable-native-tabs';

export default function TabLayout() {
    return (
        <NativeTabs
            tintColor="#E0E0E0" // silver.light
            backgroundColor="transparent"
            iconColor={{
                default: '#666666',
                selected: '#E0E0E0',
            }}
            labelStyle={{
                default: {
                    color: '#666666',
                },
                selected: {
                    color: '#E0E0E0',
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
