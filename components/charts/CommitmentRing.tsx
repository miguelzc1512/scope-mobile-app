import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { useSharedValue, useAnimatedProps, withTiming, Easing } from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface CommitmentRingProps {
    progress: number; // 0 to 100
    size?: number;
    strokeWidth?: number;
}

export function CommitmentRing({ progress, size = 160, strokeWidth = 12 }: CommitmentRingProps) {
    const { colors, isDark } = useTheme();
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;

    const animatedProgress = useSharedValue(0);

    useEffect(() => {
        animatedProgress.value = withTiming(progress, {
            duration: 1500,
            easing: Easing.out(Easing.cubic),
        });
    }, [progress, animatedProgress]);

    const animatedProps = useAnimatedProps(() => {
        const strokeDashoffset = circumference - (circumference * Math.min(animatedProgress.value, 100)) / 100;
        return {
            strokeDashoffset,
        };
    });

    const getRingColor = (p: number) => {
        if (p < 40) return '#10b981'; // Emerald
        if (p < 70) return '#f59e0b'; // Amber
        return '#f43f5e'; // Rose
    };

    const ringColor = getRingColor(progress);

    return (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={size} height={size}>
                {/* Background Track */}
                <Circle
                    stroke={isDark ? "#333333" : colors.border}
                    fill="none"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    strokeWidth={strokeWidth}
                />
                {/* Animated Progress Ring */}
                <AnimatedCircle
                    stroke={ringColor}
                    fill="none"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    animatedProps={animatedProps}
                    strokeLinecap="round"
                    rotation="-90"
                    originX={size / 2}
                    originY={size / 2}
                />
            </Svg>
            {/* Inner Label */}
            <View style={[StyleSheet.absoluteFillObject, { alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ color: colors.textPrimary }} className="text-3xl font-bold">{Math.round(progress)}%</Text>
                <Text style={{ color: colors.textMuted }} className="text-xs font-medium uppercase tracking-tight">COMPROMETIDO</Text>
            </View>
        </View>
    );
}
