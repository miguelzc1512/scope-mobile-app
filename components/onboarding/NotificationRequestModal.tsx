import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { MotiView, AnimatePresence } from 'moti';
import { Bell, Check } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface NotificationRequestModalProps {
  isVisible: boolean;
  onAccept: () => void;
  onSkip: () => void;
}

export const NotificationRequestModal: React.FC<NotificationRequestModalProps> = ({ isVisible, onAccept, onSkip }) => {
  const { colors, isDark } = useTheme();

  return (
    <AnimatePresence>
      {isVisible && (
        <View style={StyleSheet.absoluteFill} key="modal-container">
          {/* Backdrop */}
          <MotiView
            from={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.8)' }]}
          />
          
          <View style={styles.contentContainer}>
            <MotiView
               from={{ opacity: 0, scale: 0.95, translateY: 10 }}
               animate={{ opacity: 1, scale: 1, translateY: 0 }}
               exit={{ opacity: 0, scale: 0.95, translateY: 10 }}
               transition={{ type: 'timing', duration: 300 }}
               style={[
                 styles.modalCard, 
                 { 
                   backgroundColor: isDark ? '#121212' : '#ffffff',
                   borderColor: isDark ? '#222' : '#f0f0f0'
                 }
               ]}
            >
              <View style={styles.mainContent}>
                <View style={[styles.iconCircle, { backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa' }]}>
                  <Bell size={28} color={isDark ? '#fff' : '#000'} strokeWidth={1.5} />
                </View>

                <Text style={[styles.title, { color: colors.textPrimary }]}>
                  Notificaciones
                </Text>
                
                <Text style={[styles.description, { color: colors.textMuted }]}>
                  Recibe avisos sobre tus pagos y actualizaciones importantes. Puedes desactivarlas en cualquier momento.
                </Text>

                <View style={styles.buttonContainer}>
                  <TouchableOpacity 
                    onPress={onAccept}
                    activeOpacity={0.7}
                    style={[styles.primaryButton, { backgroundColor: isDark ? '#fff' : '#000' }]}
                  >
                    <Text style={[styles.primaryButtonText, { color: isDark ? '#000' : '#fff' }]}>
                      Permitir
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    onPress={onSkip}
                    activeOpacity={0.5}
                    style={styles.secondaryButton}
                  >
                    <Text style={[styles.secondaryButtonText, { color: colors.textMuted }]}>
                      Ahora no
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </MotiView>
          </View>
        </View>
      )}
    </AnimatePresence>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    flex: 1,
    padding: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 32,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  mainContent: {
    padding: 32,
    alignItems: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  description: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
    paddingHorizontal: 12,
  },
  buttonContainer: {
    width: '100%',
    gap: 8,
  },
  primaryButton: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    width: '100%',
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
});
