import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Modal } from './Modal';
import { Crown, Lock, ChevronRight, Zap } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { BlurView } from 'expo-blur';
import { SubscriptionPlanModal } from '../settings/SubscriptionPlanModal';

interface PremiumFeatureModalProps {
    isOpen: boolean;
    onClose: () => void;
    featureName: string;
    limitValue?: number;
    message?: string;
}

const { width } = Dimensions.get('window');

export function PremiumFeatureModal({ isOpen, onClose, featureName, limitValue, message }: PremiumFeatureModalProps) {
    const { colors, isDark } = useTheme();
    const [showPlans, setShowPlans] = React.useState(false);

    const allowedLimitFeatures = ['suscrip', 'compromiso', 'tarjeta', 'bucket', 'deuda'];
    const shouldShowLimit = limitValue !== undefined && allowedLimitFeatures.some(f => featureName.toLowerCase().includes(f));

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title="">
                <View style={s.container}>
                    {/* Header Icon */}
                    <View style={[s.iconContainer, { backgroundColor: isDark ? 'rgba(251, 191, 36, 0.1)' : '#FEF3C7' }]}>
                        <Crown color="#FBBF24" size={42} strokeWidth={1.5} />
                    </View>

                    {/* Text Content */}
                    <Text style={[s.title, { color: colors.textPrimary }]}>¡Alcanzaste el límite!</Text>

                    <View style={[s.featureBadge, { backgroundColor: colors.surface }]}>
                        <Lock size={12} color={colors.textSecondary} style={{ marginRight: 6 }} />
                        <Text style={[s.featureName, { color: colors.textSecondary }]}>
                            {featureName} {shouldShowLimit ? `(${limitValue} máx.)` : ''}
                        </Text>
                    </View>

                    <Text style={[s.description, { color: colors.textSecondary }]}>
                        {message || `Tu plan actual tiene un límite en esta función. Actualiza a Pro o Elite para disfrutar de acceso ilimitado y funciones avanzadas.`}
                    </Text>

                    {/* Benefits List */}
                    <View style={s.benefitsContainer}>
                        <View style={s.benefitRow}>
                            <Zap size={16} color="#FBBF24" />
                            <Text style={[s.benefitText, { color: colors.textPrimary }]}>Analítica avanzada e IA</Text>
                        </View>
                        <View style={s.benefitRow}>
                            <Zap size={16} color="#FBBF24" />
                            <Text style={[s.benefitText, { color: colors.textPrimary }]}>Sincronización ilimitada</Text>
                        </View>
                        <View style={s.benefitRow}>
                            <Zap size={16} color="#FBBF24" />
                            <Text style={[s.benefitText, { color: colors.textPrimary }]}>Soporte prioritario</Text>
                        </View>
                    </View>

                    {/* Action Button */}
                    <TouchableOpacity
                        style={[
                            s.upgradeButton,
                            {
                                backgroundColor: isDark ? '#ffffff' : '#000000',
                                shadowColor: isDark ? '#ffffff' : '#000000',
                                elevation: isDark ? 10 : 5
                            }
                        ]}
                        activeOpacity={0.8}
                        onPress={() => {
                            onClose();
                            setTimeout(() => setShowPlans(true), 400);
                        }}
                    >
                        <Text style={[s.upgradeButtonText, { color: isDark ? '#000000' : '#ffffff' }]}>Ver Planes de Suscripción</Text>
                        <ChevronRight size={18} color={isDark ? '#000000' : '#ffffff'} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={onClose}
                        style={s.maybeLater}
                    >
                        <Text style={[s.maybeLaterText, { color: colors.textMuted }]}>Quizás más tarde</Text>
                    </TouchableOpacity>
                </View>
            </Modal>

            <SubscriptionPlanModal
                isOpen={showPlans}
                onClose={() => setShowPlans(false)}
            />
        </>
    );
}

const s = StyleSheet.create({
    container: {
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingBottom: 20,
    },
    iconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: '900',
        marginBottom: 12,
        textAlign: 'center',
    },
    featureBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        marginBottom: 20,
    },
    featureName: {
        fontSize: 12,
        fontWeight: '800',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    description: {
        fontSize: 15,
        lineHeight: 22,
        textAlign: 'center',
        marginBottom: 32,
        paddingHorizontal: 20,
    },
    benefitsContainer: {
        width: '100%',
        backgroundColor: 'rgba(0,0,0,0.02)',
        borderRadius: 24,
        padding: 20,
        marginBottom: 32,
    },
    benefitRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 12,
    },
    benefitText: {
        fontSize: 14,
        fontWeight: '700',
    },
    upgradeButton: {
        width: '100%',
        height: 60,
        borderRadius: 30,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
        marginBottom: 16,
    },
    upgradeButtonText: {
        fontSize: 16,
        fontWeight: '900',
    },
    maybeLater: {
        padding: 10,
    },
    maybeLaterText: {
        fontSize: 14,
        fontWeight: '700',
    }
});
