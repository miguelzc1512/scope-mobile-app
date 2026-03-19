import React from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';

interface LiquidGlassProps extends ViewProps {
    intensity?: number;
    tint?: 'light' | 'extraLight' | 'dark' | 'systemThinMaterialDark' | 'systemMaterialDark' | 'default' | 'systemMaterial';
    borderRadius?: number;
    children: React.ReactNode;
}

export function LiquidGlass({
    intensity = 100,
    tint = 'default',
    borderRadius = 32,
    children,
    style,
    ...props
}: LiquidGlassProps) {
    return (
        <View style={[{ overflow: 'hidden' }, styles.container, { borderRadius }, style]} {...props}>
            <BlurView
                intensity={intensity}
                tint={tint === 'default' ? 'light' : tint}
                style={StyleSheet.absoluteFill}
            />

            {/* Whiter overlay for Light Mode */}
            {(tint === 'light' || tint === 'extraLight' || tint === 'default') && (
                <View
                    style={[
                        StyleSheet.absoluteFill,
                        {
                            backgroundColor: 'rgba(255, 255, 255, 0.4)',
                            borderRadius
                        }
                    ]}
                />
            )}

            {/* Darker overlay for Dark Mode */}
            {(tint === 'dark' || tint === 'systemThinMaterialDark' || tint === 'systemMaterialDark') && (
                <View
                    style={[
                        StyleSheet.absoluteFill,
                        {
                            backgroundColor: 'rgba(0, 0, 0, 0.4)',
                            borderRadius
                        }
                    ]}
                />
            )}

            {/* Render children directly into the container to allow shell layout (gap, etc) to work */}
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        // We keep this as a default but allow overriding via props
    }
});
