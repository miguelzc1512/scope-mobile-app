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
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withSpring,
    runOnJS,
    useAnimatedScrollHandler,
    interpolate,
    Extrapolate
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
    onFullyClosed?: () => void;
}

const SPRING_CONFIG = {
    damping: 20,
    stiffness: 150,
    mass: 0.8,
};

export function Modal({ isOpen, onClose, title, description, children, backgroundColor, hideHeader, onFullyClosed }: ModalProps) {
    const contextInsets = React.useContext(SafeAreaInsetsContext);
    const insets = contextInsets || { top: 0, bottom: 0, left: 0, right: 0 };
    const [visible, setVisible] = React.useState(isOpen);
    const opacity = useSharedValue(0);
    const translateY = useSharedValue(SCREEN_HEIGHT);
    const scrollY = useSharedValue(0);
    const { colors: theme, isDark } = useTheme();

    const internalClose = () => {
        if (isOpen) {
            onClose();
        }
    };

    useEffect(() => {
        if (isOpen) {
            setVisible(true);
            opacity.value = withTiming(1, { duration: 300 });
            translateY.value = withSpring(0, SPRING_CONFIG);
        } else {
            if (visible) {
                translateY.value = withSpring(SCREEN_HEIGHT, { ...SPRING_CONFIG, damping: 25, stiffness: 200 });
                opacity.value = withTiming(0, { duration: 150 }, (finished) => {
                    if (finished) {
                        runOnJS(setVisible)(false);
                        if (Platform.OS !== 'ios' && onFullyClosed) {
                            runOnJS(onFullyClosed)();
                        }
                    }
                });
            }
        }
    }, [isOpen]);

    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.value = event.contentOffset.y;
        },
    });

    const isAtTop = useSharedValue(true);
    const hasThresholdHapticThrown = useSharedValue(false);

    const panGesture = Gesture.Pan()
        .onUpdate((event) => {
            if (scrollY.value <= 0) {
                // Moving down at the top of the scroll
                if (event.translationY > 0) {
                    translateY.value = event.translationY;
                    
                    if (translateY.value > 100 && !hasThresholdHapticThrown.value) {
                        hasThresholdHapticThrown.value = true;
                        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
                    } else if (translateY.value <= 100 && hasThresholdHapticThrown.value) {
                        hasThresholdHapticThrown.value = false;
                    }
                } else {
                    // Rubber band effect for pulling up
                    translateY.value = event.translationY * 0.2;
                }
            }
        })
        .onEnd((event) => {
            hasThresholdHapticThrown.value = false;
            if (translateY.value > 120 || (event.velocityY > 800 && translateY.value > 0)) {
                runOnJS(Haptics.notificationAsync)(Haptics.NotificationFeedbackType.Success);
                runOnJS(internalClose)();
            } else {
                translateY.value = withSpring(0, SPRING_CONFIG);
            }
        });

    const backdropStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
    }));

    const containerStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.value }],
    }));

    return (
        <RNModal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={internalClose}
            statusBarTranslucent
            onDismiss={Platform.OS === 'ios' ? onFullyClosed : undefined}
        >
            <View style={ms.wrapper} pointerEvents={isOpen ? 'auto' : 'none'}>
                <Animated.View style={[ms.backdrop, backdropStyle]}>
                    <Pressable style={ms.backdropPressable} onPress={internalClose} />
                </Animated.View>

                <View
                    style={[ms.foreground, { paddingTop: insets.top + 15 }]}
                    pointerEvents={isOpen ? "box-none" : "none"}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={ms.keyboardView}
                        keyboardVerticalOffset={0}
                    >
                        <GestureDetector gesture={panGesture}>
                            <Animated.View 
                                style={[
                                    ms.container,
                                    containerStyle,
                                    { backgroundColor: theme.surface },
                                    backgroundColor ? { backgroundColor } : null
                                ]}
                            >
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
                                            <Text style={[ms.title, { color: isDark ? theme.textPrimary : '#000000' }]}>{title}</Text>
                                            {description && (
                                                <Text style={[ms.description, { color: isDark ? theme.textSecondary : '#000000' }]}>{description}</Text>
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

                                <Animated.ScrollView
                                    onScroll={scrollHandler}
                                    style={ms.scrollView}
                                    contentContainerStyle={ms.scrollContent}
                                    showsVerticalScrollIndicator={false}
                                    keyboardShouldPersistTaps="handled"
                                    bounces={true}
                                    scrollEventThrottle={1}
                                >
                                    {children}
                                </Animated.ScrollView>
                            </Animated.View>
                        </GestureDetector>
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