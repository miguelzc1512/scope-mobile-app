import React, { useEffect, useState, useRef } from 'react';
import {
    Modal as RNModal,
    View,
    Text,
    Pressable,
    ScrollView,
    Platform,
    KeyboardAvoidingView,
    Dimensions,
    StyleSheet,
    PanResponder,
} from 'react-native';
import { X } from 'lucide-react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withSpring,
    Easing,
    runOnJS
} from 'react-native-reanimated';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: React.ReactNode;
    backgroundColor?: string;
    hideHeader?: boolean;
}

const SPRING_CONFIG = {
    damping: 20,
    stiffness: 150,
    mass: 0.8,
};

export function Modal({ isOpen, onClose, title, description, children, backgroundColor, hideHeader }: ModalProps) {
    const contextInsets = React.useContext(SafeAreaInsetsContext);
    // Surgical fix: Use context directly to avoid hook throwing if provider is missing
    const insets = contextInsets || { top: 0, bottom: 0, left: 0, right: 0 };
    const [visible, setVisible] = React.useState(isOpen);
    const opacity = useSharedValue(0);
    const translateY = useSharedValue(SCREEN_HEIGHT);
    const { isDark, colors: theme } = useTheme();

    const internalClose = () => {
        opacity.value = withTiming(0, { duration: 250 });
        translateY.value = withSpring(SCREEN_HEIGHT, SPRING_CONFIG, (finished) => {
            if (finished) {
                runOnJS(setVisible)(false);
                runOnJS(onClose)();
            }
        });
    };

    useEffect(() => {
        if (isOpen) {
            setVisible(true);
            opacity.value = withTiming(1, { duration: 300 });
            translateY.value = withSpring(0, SPRING_CONFIG);
        } else {
            opacity.value = withTiming(0, { duration: 250 });
            translateY.value = withSpring(SCREEN_HEIGHT, SPRING_CONFIG, (finished) => {
                if (finished) {
                    runOnJS(setVisible)(false);
                }
            });
        }
    }, [isOpen]);

    // Pan Responder for swipe to close gesture
    const [hasThresholdHapticThrown, setHasThresholdHapticThrown] = useState(false);

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: (evt, gestureState) => {
                return Math.abs(gestureState.dy) > 5;
            },
            onPanResponderMove: (evt, gestureState) => {
                if (gestureState.dy > 0) {
                    translateY.value = gestureState.dy;

                    // Throttle haptic feedback when crossing the threshold
                    if (gestureState.dy > 100 && !hasThresholdHapticThrown) {
                        Haptics.selectionAsync();
                        setHasThresholdHapticThrown(true);
                    } else if (gestureState.dy <= 100 && hasThresholdHapticThrown) {
                        setHasThresholdHapticThrown(false);
                    }
                }
            },
            onPanResponderRelease: (evt, gestureState) => {
                setHasThresholdHapticThrown(false);
                if (gestureState.dy > 100 || gestureState.vy > 1.2) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    internalClose();
                } else {
                    translateY.value = withSpring(0, SPRING_CONFIG);
                }
            }
        })
    ).current;

    const backdropStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
    }));

    const containerStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.value }],
    }));

    if (!visible) return null;

    return (
        <RNModal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={internalClose}
            statusBarTranslucent
        >
            <View style={ms.wrapper}>
                {/* 1. Backdrop */}
                <Animated.View style={[ms.backdrop, backdropStyle]}>
                    <Pressable style={ms.backdropPressable} onPress={internalClose} />
                </Animated.View>

                {/* 2. Foreground */}
                <View
                    style={[ms.foreground, { paddingTop: insets.top + 15 }]}
                    pointerEvents="box-none"
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={ms.keyboardView}
                        keyboardVerticalOffset={0}
                    >
                        <Animated.View style={[
                            ms.container,
                            containerStyle,
                            { backgroundColor: theme.surface },
                            backgroundColor ? { backgroundColor } : null
                        ]}>
                            {/* Background filler to hide dark backdrop during keyboard animation */}
                            <View
                                style={{
                                    position: 'absolute',
                                    top: '100%',
                                    left: 0,
                                    right: 0,
                                    height: SCREEN_HEIGHT,
                                    backgroundColor: backgroundColor || theme.surface,
                                }}
                            />

                            {/* Header Group (Expanded Drag Area) */}
                            <View {...panResponder.panHandlers}>
                                {/* Grabber Area (Draggable) */}
                                <View style={ms.grabberContainer}>
                                    <View style={[
                                        ms.grabber,
                                        { backgroundColor: theme.border },
                                        backgroundColor === 'white' ? { backgroundColor: '#E4E4E7' } : null
                                    ]} />
                                </View>

                                {!hideHeader && (
                                    <View style={ms.iosHeader}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={[ms.title, { color: theme.textPrimary }]}>{title}</Text>
                                            {description && (
                                                <Text style={[ms.description, { color: theme.textSecondary }]}>{description}</Text>
                                            )}
                                        </View>
                                        <Pressable
                                            onPress={internalClose}
                                            style={({ pressed }) => [
                                                ms.closeBtn,
                                                {
                                                    opacity: pressed ? 0.7 : 1,
                                                    backgroundColor: theme.surfaceHover
                                                }
                                            ]}
                                        >
                                            <X color={theme.textPrimary} size={18} />
                                        </Pressable>
                                    </View>
                                )}
                            </View>

                            {/* Scrollable Body */}
                            <ScrollView
                                style={ms.scrollView}
                                contentContainerStyle={ms.scrollContent}
                                showsVerticalScrollIndicator={false}
                                keyboardShouldPersistTaps="handled"
                                bounces={false}
                            >
                                {children}
                            </ScrollView>
                        </Animated.View>
                    </KeyboardAvoidingView>
                </View>
            </View>
        </RNModal>
    );
}

const ms = StyleSheet.create({
    wrapper: {
        flex: 1,
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.85)',
    },
    backdropPressable: {
        flex: 1,
    },
    foreground: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'flex-end',
    },
    keyboardView: {
        width: '100%',
        justifyContent: 'flex-end',
        flexShrink: 1,
    },
    container: {
        borderTopLeftRadius: 36,
        borderTopRightRadius: 36,
        maxHeight: SCREEN_HEIGHT * 0.9,
        width: '100%',
        flexShrink: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 20,
    },
    scrollView: {
        flexShrink: 1,
        flexGrow: 0,
    },
    iosHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingBottom: 20,
        paddingTop: 8,
    },
    grabberContainer: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 12,
        paddingBottom: 4,
        backgroundColor: 'transparent',
    },
    grabber: {
        width: 36,
        height: 5,
        borderRadius: 2.5,
    },
    title: {
        fontSize: 18,
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    description: {
        fontSize: 12,
        fontWeight: '500',
        marginTop: 2,
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingTop: 8,
        paddingBottom: 12,
    },
    footerContainer: {
        paddingHorizontal: 24,
        paddingTop: 12,
        paddingBottom: 20,
        borderTopWidth: 1,
    },
});