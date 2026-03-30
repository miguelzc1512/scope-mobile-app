import React from 'react';
import Animated, { 
    useAnimatedStyle, 
    withRepeat, 
    withTiming, 
    useSharedValue, 
    Easing
} from 'react-native-reanimated';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MotiView } from 'moti';
import { useTheme } from '../../context/ThemeContext';

interface GuidePulseProps {
    visible: boolean;
    message: string;
    position?: { top?: number; left?: number; right?: number; bottom?: number };
    alignment?: 'top' | 'bottom' | 'left' | 'right';
    messageOffset?: { x?: number; y?: number };
    onSkip?: () => void;
}

export function GuidePulse({ visible, message, position, alignment = 'bottom', messageOffset, onSkip }: GuidePulseProps) {
    const { colors, isDark } = useTheme();
    const scale = useSharedValue(1);
    const opacity = useSharedValue(0.6);

    React.useEffect(() => {
        if (visible) {
            scale.value = withRepeat(
                withTiming(2.2, { duration: 1500, easing: Easing.out(Easing.ease) }),
                -1,
                false
            );
            opacity.value = withRepeat(
                withTiming(0, { duration: 1500, easing: Easing.out(Easing.ease) }),
                -1,
                false
            );
        } else {
            scale.value = 1;
            opacity.value = 0.6;
        }
    }, [visible]);

    const pulseStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        opacity: opacity.value,
    }));

    const translateX = messageOffset?.x || 0;
    const translateY = messageOffset?.y || 0;

    if (!visible) return null;

    return (
        <View 
            pointerEvents="box-none" 
            style={[
                styles.container, 
                position
            ]}
        >
            {/* Pulsing Circle */}
            <View style={styles.pulseContainer} pointerEvents="none">
                <Animated.View
                    style={[
                        styles.pulse,
                        { backgroundColor: isDark ? '#FFFFFF' : '#000000' },
                        pulseStyle
                    ]}
                />
                <View style={[styles.dot, { backgroundColor: isDark ? '#FFFFFF' : '#000000' }]} />
            </View>

            {/* Message Tooltip */}
            <MotiView
                from={{ opacity: 0, scale: 0.9, translateY: (alignment === 'bottom' ? 10 : -10) + translateY, translateX }}
                animate={{ opacity: 1, scale: 1, translateY, translateX }}
                style={[
                    styles.tooltip,
                    { 
                        backgroundColor: isDark ? '#FFFFFF' : '#000000',
                        [alignment === 'top' ? 'bottom' : 'top']: 50,
                    }
                ]}
            >
                <Text style={{ color: isDark ? '#000000' : '#FFFFFF' }} className="font-bold text-xs text-center">
                    {message}
                </Text>
                
                {onSkip && (
                    <TouchableOpacity 
                        onPress={onSkip} 
                        style={styles.skipButton}
                        activeOpacity={0.7}
                    >
                        <Text style={{ color: isDark ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.6)', fontSize: 10, marginTop: 6, textDecorationLine: 'underline' }} className="text-center font-medium">
                            Omitir Tutorial
                        </Text>
                    </TouchableOpacity>
                )}
            </MotiView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        zIndex: 9999,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pulseContainer: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pulse: {
        position: 'absolute',
        width: 30,
        height: 30,
        borderRadius: 15,
    },
    dot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    tooltip: {
        position: 'absolute',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 16,
        minWidth: 150,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 10,
    },
    skipButton: {
        marginTop: 2,
        alignSelf: 'center',
    },
    arrow: {
        position: 'absolute',
        left: '50%',
        marginLeft: -8,
        width: 0,
        height: 0,
        borderLeftWidth: 8,
        borderRightWidth: 8,
        borderBottomWidth: 8,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
    }
});

