import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    useDerivedValue,
    withSpring,
    interpolate,
    Extrapolation,
} from 'react-native-reanimated';
import { DeviceMotion } from 'expo-sensors';
import { LinearGradient } from 'expo-linear-gradient';
import {
    Canvas,
    Fill,
    Shader,
    Skia,
    vec,
    Path as SkiaPath,
} from '@shopify/react-native-skia';
import type { CreditCard } from '../../types';

// ── DIMENSIONES DE LA TARJETA ──
const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_WIDTH = SCREEN_WIDTH - 48;
const CARD_HEIGHT = 232;

// ── COLORES DE FONDO ──
export const COLOR_DEFINITIONS: Record<string, { colors: readonly [string, string, ...string[]] }> = {
    'bg-zinc-900': { colors: ['#27272a', '#18181b'] },
    'bg-blue-600': { colors: ['#2563eb', '#1d4ed8'] },
    'bg-indigo-600': { colors: ['#4f46e5', '#4338ca'] },
    'bg-emerald-600': { colors: ['#10b981', '#059669'] },
    'bg-rose-600': { colors: ['#f43f5e', '#e11d48'] },
    'bg-amber-600': { colors: ['#f59e0b', '#d97706'] },
    'bg-purple-600': { colors: ['#9333ea', '#7c3aed'] },
    'bg-slate-600': { colors: ['#64748b', '#475569'] },
    'card-silver': { colors: ['#d4d4d4', '#9e9e9e'] },
    'card-gold': { colors: ['#f5d76e', '#b68924'] },
    'card-black-metal': { colors: ['#2a2a2a', '#0a0a0a'] },
};

// ── EL PATH DE SU LOGO ──
const SU_LOGO_ESPECIFICO_PATH = "M18.62,98.21c-7.18-2.35-13.39-5.64-18.62-9.89l11.51-16.12c8.4,6.59,18.2,9.89,29.39,9.89,5.6,0,10.04-.95,13.34-2.84,3.3-1.9,4.94-4.47,4.94-7.72,0-3.07-1.54-5.46-4.61-7.18-3.07-1.71-7.95-2.93-14.63-3.66-12.92-1.44-22.37-4.47-28.38-9.08-6.01-4.61-9.01-11.2-9.01-19.78,0-5.78,1.62-10.88,4.88-15.31,3.25-4.42,7.81-7.86,13.68-10.29,5.87-2.44,12.64-3.66,20.32-3.66,6.59,0,13.02.95,19.3,2.84,6.28,1.9,11.81,4.56,16.59,7.99l-10.43,15.58c-7.41-5.15-15.58-7.72-24.52-7.72-5.51,0-9.91.9-13.21,2.71-3.3,1.81-4.94,4.25-4.94,7.31s1.42,5.28,4.27,6.91,7.61,2.84,14.29,3.66c12.82,1.45,22.39,4.63,28.72,9.55,6.32,4.92,9.48,11.67,9.48,20.25,0,5.96-1.67,11.22-5.01,15.78-3.34,4.56-8.04,8.08-14.09,10.57-6.05,2.48-13,3.73-20.86,3.73s-15.24-1.17-22.42-3.52Z M113.99,95.5c-7.72-4.15-13.68-9.98-17.88-17.47-4.2-7.49-6.3-16.12-6.3-25.87s2.14-18.4,6.43-25.94c4.29-7.54,10.27-13.36,17.95-17.47,7.67-4.11,16.43-6.16,26.28-6.16,14,0,26.01,4.92,36.03,14.76l-13.68,13.68c-6.05-5.78-13.32-8.67-21.81-8.67-5.69,0-10.72,1.24-15.1,3.72-4.38,2.48-7.77,5.98-10.16,10.5-2.39,4.52-3.59,9.71-3.59,15.58s1.2,11.06,3.59,15.58c2.39,4.52,5.78,8.02,10.16,10.5,4.38,2.48,9.41,3.73,15.1,3.73,4.51,0,8.85-.81,13-2.44,4.15-1.63,7.76-3.97,10.84-7.04l13,14.49c-10.21,9.84-22.53,14.76-36.98,14.76-10.21,0-19.17-2.08-26.89-6.23Z M377.11,20.73c-2.98-5.15-7.2-9.1-12.67-11.85-5.46-2.75-11.85-4.13-19.17-4.13h-45.38v94.82h22.21v-26.82h23.16c7.32,0,13.7-1.38,19.17-4.13,5.46-2.75,9.69-6.71,12.67-11.85,2.98-5.15,4.47-11.15,4.47-18.02s-1.49-12.87-4.47-18.02ZM355.37,49.44c-2.76,2.62-6.48,3.93-11.17,3.93h-22.21v-28.99h22.21c4.69,0,8.42,1.31,11.17,3.93,2.75,2.62,4.13,6.14,4.13,10.57s-1.38,7.95-4.13,10.57Z M415.98,80.87 L468.27,80.87 L468.27,99.56 L394.45,99.56 L394.45,4.74 L466.78,4.74 L466.78,23.3 L415.98,23.3 L415.98,42.54 L464.07,42.54 L464.07,60.42 L415.98,60.42 Z M271.28,13.82l-14.6,14.6c-5.56-4.86-12.83-7.8-20.78-7.8-16.8,0-30.53,13.11-31.54,29.65h-20.64c1.02-27.94,23.99-50.27,52.18-50.27,13.65,0,26.09,5.24,35.38,13.82Z M288.12,52.22c0,28.84-23.38,52.23-52.22,52.23-13.61,0-26.01-5.21-35.3-13.74l14.61-14.61c5.55,4.81,12.78,7.72,20.69,7.72,17.45,0,31.6-14.15,31.6-31.6,0-7.92-2.91-15.15-7.72-20.69l14.6-14.6c8.54,9.3,13.74,21.69,13.74,35.29Z M212.1,73l-14.6,14.6c-8.07-8.74-13.18-20.25-13.76-32.93h20.65c.54,7,3.36,13.36,7.71,18.33Z";

// ── SHADERS ──
const SHADER_SRC = `
uniform float2 iResolution;
uniform float2 iTilt;

half3 spectrum(float t) {
    return half3(
        0.5 + 0.4 * cos(6.283 * (t + 0.0)),
        0.5 + 0.4 * cos(6.283 * (t + 0.33)),
        0.5 + 0.4 * cos(6.283 * (t + 0.67))
    );
}

half4 main(float2 xy) {
    float GA = 2.39996;
    float SC = 11.0;
    float NP = 400.0;
    float2 O = float2(iResolution.x * 0.5, iResolution.y * 1.05);
    float3 L = normalize(float3(-iTilt.x * 1.5, -iTilt.y * 1.5, 1.0));
    float fR = length(xy - O);

    float bd = 999.0;
    float bi = 0.0;
    float2 bp = float2(0.0);

    for (float i = 1.0; i <= 400.0; i += 1.0) {
        float r = SC * sqrt(i);
        if (abs(r - fR) > 6.0) continue;
        float a = i * GA;
        float2 p = O + r * float2(cos(a), sin(a));
        float d = length(xy - p);
        if (d < bd) { bd = d; bp = p; bi = i; }
    }

    float PR_actual = mix(4.0, 1.8, sqrt(bi / NP));
    float dist = bd / PR_actual;
    if (dist > 1.0) return half4(0.0);

    float3 N = normalize(float3((xy - bp) / PR_actual, 0.5));
    float spec = pow(max(dot(N, L), 0.0), 8.0); 
    
    float globalColor = (xy.x + xy.y) * 0.002 + iTilt.x * 0.5;
    half3 ic = spectrum(globalColor);

    float pattern = sin(dist * 10.0) * 0.5 + 0.5;
    half3 col = ic * (0.4 + spec * 0.6 + pattern * 0.1);

    float al = smoothstep(1.0, 0.0, dist) * (0.05 + spec * 0.7);

    return half4(col * al, al);
}
`;

const BRUSHED_SRC = `
uniform float2 iResolution;

float hash(float2 p) {
    p = fract(p * float2(233.34, 851.73));
    p += dot(p, p + 23.45);
    return fract(p.x * p.y);
}

half4 main(float2 xy) {
    float stretch = hash(float2(xy.x * 0.15, floor(xy.y * 1.5)));
    float fine    = hash(float2(xy.x * 0.5, floor(xy.y * 3.0)));
    float grain   = stretch * 0.6 + fine * 0.4;
    float v = grain * 0.08;
    return half4(v, v, v, v);
}
`;

const GRID_SRC = `
uniform float2 iResolution;
uniform float2 iTilt;

half4 main(float2 xy) {
    float gx = abs(sin(xy.x * 0.8)) * abs(sin(xy.y * 0.8));
    float grid = 1.0 - smoothstep(0.0, 0.06, gx);
    float3 L = normalize(float3(-iTilt.x * 2.0, -iTilt.y * 2.0, 1.0));
    float  glint = max(dot(float3(0.0, 0.0, 1.0), L), 0.0);
    float  v = grid * 0.03 * (0.3 + glint * 0.7);
    return half4(v, v, v * 1.2, v);
}
`;

const ILLUSTRATION_SHADER = `
uniform float2 iResolution;
uniform float2 iTilt;

half3 spectrum(float t) {
    return half3(
        0.5 + 0.5 * cos(6.283 * (t + 0.0)),
        0.5 + 0.5 * cos(6.283 * (t + 0.33)),
        0.5 + 0.5 * cos(6.283 * (t + 0.67))
    );
}

half4 main(float2 xy) {
    float3 L = normalize(float3(-iTilt.x * 3.0, -iTilt.y * 3.0, 1.0));
    float3 N = float3(0.0, 0.0, 1.0);
    
    float spec = pow(max(dot(N, L), 0.0), 5.0);
    float colorShift = (xy.x / iResolution.x) * 0.5 + iTilt.x * 0.5;
    half3 rainbow = spectrum(colorShift);
    float lines = sin(xy.y * 3.0) * 0.05;
    
    half3 finalCol = rainbow * (0.8 + spec * 1.5 + lines);
    float alpha = 0.15 + smoothstep(0.05, 0.5, spec) * 0.85;
    
    return half4(finalCol * alpha, alpha); 
}
`;

let hologramShader: ReturnType<typeof Skia.RuntimeEffect.Make> | null = null;
try { hologramShader = Skia.RuntimeEffect.Make(SHADER_SRC); } catch (_) { }

let brushedShader: ReturnType<typeof Skia.RuntimeEffect.Make> | null = null;
try { brushedShader = Skia.RuntimeEffect.Make(BRUSHED_SRC); } catch (_) { }

let gridShader: ReturnType<typeof Skia.RuntimeEffect.Make> | null = null;
try { gridShader = Skia.RuntimeEffect.Make(GRID_SRC); } catch (_) { }

let sealEffect: ReturnType<typeof Skia.RuntimeEffect.Make> | null = null;
try { sealEffect = Skia.RuntimeEffect.Make(ILLUSTRATION_SHADER); } catch (_) { }

const getNetworkLabel = (icon: string) => {
    switch (icon) {
        case 'visa': return 'VISA';
        case 'mastercard': return 'MasterCard';
        case 'amex': return 'AMEX';
        default: return 'CARD';
    }
};

interface HolographicCardProps {
    card: CreditCard;
    isPreview?: boolean;
}

export function HolographicCard({ card, isPreview = false }: HolographicCardProps) {
    const colorDef = COLOR_DEFINITIONS[card.color] ?? COLOR_DEFINITIONS['bg-zinc-900'];
    const isMetallic = card.color.startsWith('card-');

    // Gyroscope
    const pitch = useSharedValue(0.7);
    const roll = useSharedValue(0);

    useEffect(() => {
        if (isPreview) return;
        let sub: any;
        (async () => {
            if (!(await DeviceMotion.isAvailableAsync())) return;
            DeviceMotion.setUpdateInterval(16);
            sub = DeviceMotion.addListener(({ rotation }) => {
                if (rotation.beta !== undefined && rotation.gamma !== undefined) {
                    pitch.value = withSpring(rotation.beta, { damping: 20, stiffness: 200 });
                    roll.value = withSpring(rotation.gamma, { damping: 20, stiffness: 200 });
                }
            });
        })();
        return () => { if (sub) sub.remove(); };
    }, [isPreview]);

    // Shader uniforms
    const uniforms = useDerivedValue(() => ({
        iResolution: vec(CARD_WIDTH, CARD_HEIGHT),
        iTilt: vec(
            interpolate(roll.value, [-0.6, 0.6], [-1.2, 1.2], Extrapolation.CLAMP),
            interpolate(pitch.value, [0.1, 1.3], [-1.2, 1.2], Extrapolation.CLAMP),
        ),
    }));

    // ── 1. ANIMACIÓN DE LA TARJETA (INCLUYE SOMBRA DINÁMICA) ──
    const animatedStyle = useAnimatedStyle(() => {
        if (isPreview) return {};
        const mx = 12; // Ángulo máximo de rotación
        const rX = interpolate(pitch.value, [0.2, 1.2], [-mx, mx], Extrapolation.CLAMP);
        const rY = interpolate(roll.value, [-0.5, 0.5], [-mx, mx], Extrapolation.CLAMP);

        return {
            transform: [{ perspective: 1000 }, { rotateX: `${rX}deg` }, { rotateY: `${rY}deg` }],
            shadowOffset: {
                width: interpolate(rY, [-mx, mx], [15, -15]),
                height: interpolate(rX, [-mx, mx], [20, 5])
            },
            shadowOpacity: interpolate(Math.abs(rX) + Math.abs(rY), [0, 2 * mx], [0.3, 0.5]),
            shadowRadius: interpolate(Math.abs(rX) + Math.abs(rY), [0, 2 * mx], [15, 25]),
            elevation: 14,
        };
    });

    // ── 2. ANIMACIÓN DE LA CAPA DE BRILLO O GLARE (SE MUEVE OPUESTO A LA INCLINACIÓN) ──
    const glareStyle = useAnimatedStyle(() => {
        if (isPreview || !isMetallic) return { opacity: 0 };
        const tx = interpolate(roll.value, [-0.5, 0.5], [120, -120], Extrapolation.CLAMP);
        const ty = interpolate(pitch.value, [0.2, 1.2], [120, -120], Extrapolation.CLAMP);
        const opacity = interpolate(Math.abs(pitch.value - 0.7) + Math.abs(roll.value), [0, 1.1], [0.4, 0.9], Extrapolation.CLAMP);

        return {
            transform: [{ translateX: tx }, { translateY: ty }, { scale: 1.5 }],
            opacity: opacity,
        };
    });

    // ── 3. ANIMACIÓN DE CLEAR COAT (REFLEJO DISTANTE) ──
    const specAnimatedStyle = useAnimatedStyle(() => {
        if (isPreview || !isMetallic) return { opacity: 0 };
        const tx = interpolate(roll.value, [-0.5, 0.5], [50, -50], Extrapolation.CLAMP);
        const ty = interpolate(pitch.value, [0.2, 1.2], [40, -40], Extrapolation.CLAMP);
        const opacity = interpolate(Math.abs(pitch.value - 0.7) + Math.abs(roll.value), [0, 1], [0.8, 0.4], Extrapolation.CLAMP);
        return { transform: [{ translateX: tx }, { translateY: ty }, { scale: 1.5 }], opacity };
    });

    return (
        <Animated.View style={[styles.card, { shadowColor: '#000' }, animatedStyle]}>
            <LinearGradient colors={colorDef.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />

            {/* Brushed metal texture (solo tarjetas metálicas) */}
            {isMetallic && brushedShader && (
                <Canvas style={[StyleSheet.absoluteFill, { zIndex: 5 }]} pointerEvents="none">
                    <Fill>
                        <Shader source={brushedShader} uniforms={{ iResolution: vec(CARD_WIDTH, CARD_HEIGHT) }} />
                    </Fill>
                </Canvas>
            )}

            {/* Micro-grid security pattern */}
            {gridShader && (
                <Canvas style={[StyleSheet.absoluteFill, { zIndex: 8 }]} pointerEvents="none">
                    <Fill>
                        <Shader source={gridShader} uniforms={uniforms} />
                    </Fill>
                </Canvas>
            )}

            {/* HOLOGRAMA EN ESQUINA SUPERIOR DERECHA (EL SELLO/LOGO VECTORIAL) */}
            <Canvas style={[StyleSheet.absoluteFill, { zIndex: 10 }]} pointerEvents="none">
                {sealEffect && (
                    <SkiaPath
                        path={SU_LOGO_ESPECIFICO_PATH}
                        transform={[
                            { translateX: CARD_WIDTH - 120 },
                            { translateY: 20 },
                            { scale: 0.20 }
                        ]}
                    >
                        <Shader source={sealEffect} uniforms={uniforms} />
                    </SkiaPath>
                )}
            </Canvas>

            {/* ═══ CAPA DE BRILLO DE SUPERFICIE (GLARE) ═══ */}
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 15 }, glareStyle]}>
                <LinearGradient
                    colors={['transparent', 'rgba(255,255,255,0.25)', 'transparent']}
                    locations={[0.2, 0.5, 0.8]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ width: '200%', height: '200%', position: 'absolute', left: '-50%', top: '-50%' }}
                />
            </Animated.View>

            {/* Clear Coat specular (distant light reflection, adds volume) */}
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 16 }, specAnimatedStyle]}>
                <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.15)', 'rgba(255,255,255,0)']} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            </Animated.View>

            {/* Card content */}
            <View style={styles.content}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Text style={styles.network}>{getNetworkLabel(card.icon)}</Text>
                </View>
                <View style={styles.chip} />
                <View style={{ marginTop: 'auto' }}>
                    <Text style={styles.cardNumber}>•••• •••• •••• {card.last4Digits}</Text>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 8 }}>
                        <View>
                            <Text style={styles.label}>TITULAR</Text>
                            <Text style={styles.alias}>{card.alias}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            {card.expiryDate ? (
                                <>
                                    <Text style={styles.label}>VENCE</Text>
                                    <Text style={styles.expiry}>{card.expiryDate}</Text>
                                </>
                            ) : (
                                <>
                                    <Text style={styles.label}>CORTE / PAGO</Text>
                                    <Text style={styles.expiry}>{card.cutoffDay} / {card.paymentDueDay}</Text>
                                </>
                            )}
                        </View>
                    </View>
                </View>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    card: { width: '100%', minHeight: CARD_HEIGHT, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000' },
    content: { ...StyleSheet.absoluteFillObject, padding: 20, justifyContent: 'space-between', zIndex: 20 },
    network: { color: '#fff', fontWeight: 'bold', fontSize: 18, letterSpacing: 3, textShadowColor: 'rgba(0,0,0,0.7)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
    chip: { width: 44, height: 32, borderRadius: 6, backgroundColor: '#e8c84a', borderWidth: 1, borderColor: '#c9a832', marginTop: 12 },
    cardNumber: { color: '#fff', fontFamily: 'monospace', fontSize: 20, letterSpacing: 3, marginBottom: 8, textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 },
    label: { color: 'rgba(255,255,255,0.6)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 2 },
    alias: { color: '#fff', fontWeight: '600', fontSize: 14, textTransform: 'uppercase', letterSpacing: 1, textShadowColor: 'rgba(0,0,0,0.7)', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 },
    expiry: { color: '#fff', fontWeight: '600', fontFamily: 'monospace', fontSize: 14, textShadowColor: 'rgba(0,0,0,0.7)', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 },
});