import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Animated,
} from 'react-native';
import { BlurView } from 'expo-blur';
import {
  CheckCircle2,
  AlertTriangle,
  Trash2,
  ArrowUpCircle,
  Info,
} from 'lucide-react-native';
import ThemeText from './ThemeText';
import { Colors } from '../constants/theme';
import { triggerLight } from '../utils/haptics';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger' | 'update';

export interface CustomAlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

interface CustomAlertModalProps {
  visible: boolean;
  title: string;
  message?: string;
  variant?: AlertVariant;
  buttons?: CustomAlertButton[];
  onClose: () => void;
}

const VARIANT_CONFIG: Record<
  AlertVariant,
  { color: string; bg: string; border: string; Icon: React.ComponentType<any> }
> = {
  success: {
    color: '#34C759',
    bg: 'rgba(52, 199, 89, 0.14)',
    border: 'rgba(52, 199, 89, 0.32)',
    Icon: CheckCircle2,
  },
  danger: {
    color: '#FF453A',
    bg: 'rgba(255, 69, 58, 0.14)',
    border: 'rgba(255, 69, 58, 0.32)',
    Icon: Trash2,
  },
  warning: {
    color: '#FFD700',
    bg: 'rgba(255, 215, 0, 0.14)',
    border: 'rgba(255, 215, 0, 0.32)',
    Icon: AlertTriangle,
  },
  update: {
    color: Colors.primary,
    bg: 'rgba(0, 122, 255, 0.16)',
    border: 'rgba(0, 122, 255, 0.35)',
    Icon: ArrowUpCircle,
  },
  info: {
    color: '#64D2FF',
    bg: 'rgba(100, 210, 255, 0.14)',
    border: 'rgba(100, 210, 255, 0.32)',
    Icon: Info,
  },
};

const CustomAlertModal: React.FC<CustomAlertModalProps> = ({
  visible,
  title,
  message,
  variant = 'info',
  buttons,
  onClose,
}) => {
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      scaleAnim.setValue(0.9);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          damping: 20,
          stiffness: 280,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, scaleAnim, opacityAnim]);

  const resolvedButtons: CustomAlertButton[] =
    buttons && buttons.length > 0 ? buttons : [{ text: 'OK', style: 'default' }];

  const { color, bg, border, Icon } = VARIANT_CONFIG[variant];
  const isTwoButtons = resolvedButtons.length === 2;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View
          style={[
            styles.cardWrap,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <BlurView intensity={75} tint="dark" style={styles.card}>
            <View style={[styles.iconBox, { backgroundColor: bg, borderColor: border }]}>
              <Icon size={26} color={color} strokeWidth={2.2} />
            </View>

            <ThemeText style={styles.title}>{title}</ThemeText>
            {!!message && <ThemeText style={styles.message}>{message}</ThemeText>}

            <View style={[styles.actions, isTwoButtons && styles.actionsRow]}>
              {resolvedButtons.map((btn, idx) => {
                const isCancel = btn.style === 'cancel';
                const isDestructive = btn.style === 'destructive';
                return (
                  <TouchableOpacity
                    key={`${btn.text}-${idx}`}
                    activeOpacity={0.82}
                    style={[
                      styles.btn,
                      isTwoButtons && styles.btnHalf,
                      isCancel && styles.btnCancel,
                      isDestructive && styles.btnDestructive,
                      !isCancel && !isDestructive && styles.btnPrimary,
                    ]}
                    onPress={() => {
                      triggerLight();
                      onClose();
                      btn.onPress?.();
                    }}
                  >
                    <ThemeText
                      style={[
                        styles.btnText,
                        isCancel && styles.btnCancelText,
                        isDestructive && styles.btnDestructiveText,
                      ]}
                    >
                      {btn.text}
                    </ThemeText>
                  </TouchableOpacity>
                );
              })}
            </View>
          </BlurView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 26,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.55,
    shadowRadius: 30,
    elevation: 20,
  },
  card: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    backgroundColor: 'rgba(11, 14, 22, 0.94)',
    alignItems: 'center',
  },
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    color: '#FFF',
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  message: {
    color: 'rgba(255, 255, 255, 0.68)',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  actions: {
    width: '100%',
    gap: 10,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  btn: {
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnHalf: {
    flex: 1,
  },
  btnPrimary: {
    backgroundColor: Colors.primary,
  },
  btnCancel: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  btnDestructive: {
    backgroundColor: 'rgba(255, 69, 58, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.45)',
  },
  btnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
  btnCancelText: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontWeight: '700',
  },
  btnDestructiveText: {
    color: '#FF453A',
  },
});

export default CustomAlertModal;
