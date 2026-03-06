import React from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';

interface LiquidGlassProps extends ViewProps {
    intensity?: number;
    tint?: 'light' | 'extraLight' | 'dark' | 'systemThinMaterialDark' | 'systemMaterialDark';
    borderRadius?: number;
    children: React.ReactNode;
}

export function LiquidGlass({
    intensity = 100,
    tint = 'systemThinMaterialDark',
    borderRadius = 32,
    children,
    style,
    ...props
}: LiquidGlassProps) {
    return (
        <View style={[styles.container, { borderRadius }, style]} {...props}>
            <BlurView
                intensity={intensity}
                tint={tint}
                style={StyleSheet.absoluteFill}
            />

            {/* Native material rim */}
            <View
                style={[
                    StyleSheet.absoluteFill,
                    {
                        borderRadius,
                        borderWidth: 0.5,
                        borderColor: 'rgba(255, 255, 255, 0.1)',
                    }
                ]}
                pointerEvents="none"
            />

            {/* Render children directly into the container to allow shell layout (gap, etc) to work */}
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        overflow: 'hidden',
    }
});
