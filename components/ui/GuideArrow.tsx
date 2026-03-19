import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { 
    useAnimatedStyle, 
    withRepeat, 
    withTiming, 
    useSharedValue, 
    Easing,
} from 'react-native-reanimated';
import { ChevronDown } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { MotiView } from 'moti';

interface GuideArrowProps {
    visible: boolean;
    message: string;
}

export function GuideArrow({ visible, message }: GuideArrowProps) {
    const { isDark } = useTheme();
    const translateY = useSharedValue(0);

    React.useEffect(() => {
        if (visible) {
            translateY.value = withRepeat(
                withTiming(15, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
                -1,
                true
            );
        } else {
            translateY.value = 0;
        }
    }, [visible]);

    const arrowStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.value }],
    }));

    if (!visible) return null;

    return (
        <View style={styles.container} pointerEvents="none">
            <MotiView
                from={{ opacity: 0, scale: 0.9, marginBottom: -20 }}
                animate={{ opacity: 1, scale: 1, marginBottom: 0 }}
                style={[
                    styles.tooltip,
                    { backgroundColor: isDark ? '#FFFFFF' : '#000000' }
                ]}
            >
                <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-bold text-sm text-center">
                    {message}
                </Text>
            </MotiView>
            
            <Animated.View style={arrowStyle}>
                <ChevronDown size={48} color={isDark ? '#FFFFFF' : '#000000'} strokeWidth={3} />
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 80,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 10000,
    },
    tooltip: {
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 20,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 10,
    }
});
