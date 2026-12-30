import React, { useState } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Pressable,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { ExternalLink, X, Check } from 'lucide-react-native';
import Svg, { Path, Circle, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import ThemeText from './ThemeText';
import { triggerLight, triggerSuccess } from '../utils/haptics';

export const TelegramIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Defs>
      <SvgLinearGradient id="tgOfficialGrad" x1="12" y1="0" x2="12" y2="24" gradientUnits="userSpaceOnUse">
        <Stop offset="0%" stopColor="#2AABEE" />
        <Stop offset="100%" stopColor="#229ED9" />
      </SvgLinearGradient>
    </Defs>
    <Circle cx="12" cy="12" r="12" fill="url(#tgOfficialGrad)" />
    <Path
      d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"
      fill="#FFFFFF"
    />
  </Svg>
);

export const TELEGRAM_CHANNELS = [
  {
    id: 'studywithgaurav0',
    title: 'Study With Gaurav',
    handle: '@studywithgaurav0',
    url: 'https://t.me/studywithgaurav0',
  },
  {
    id: 'allinonemodz4u',
    title: 'All In One Modz 4U',
    handle: '@allinonemodz4u',
    url: 'https://t.me/allinonemodz4u',
  },
];

interface TelegramJoinModalProps {
  visible: boolean;
  onClose: (dontShowAgain?: boolean) => void;
}

const TelegramJoinModal: React.FC<TelegramJoinModalProps> = ({
  visible,
  onClose,
}) => {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  const handleOpenChannel = (url: string) => {
    triggerSuccess();
    Linking.openURL(url).catch(() => {});
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={() => onClose(dontShowAgain)}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => onClose(dontShowAgain)}
        />

        <View style={styles.cardWrap}>
          <BlurView intensity={80} tint="dark" style={styles.card}>
            <TouchableOpacity
              style={styles.closeCircle}
              onPress={() => {
                triggerLight();
                onClose(dontShowAgain);
              }}
              activeOpacity={0.8}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X color="rgba(255,255,255,0.78)" size={17} />
            </TouchableOpacity>

            <View style={styles.iconCircle}>
              <TelegramIcon size={56} />
            </View>

            <View style={styles.badge}>
              <ThemeText style={styles.badgeText}>TELEGRAM CHANNELS</ThemeText>
            </View>

            <ThemeText style={styles.title}>Join Our Telegram</ThemeText>
            <ThemeText style={styles.subtitle}>
              Join the group for latest content or updates
            </ThemeText>

            <View style={styles.channelsList}>
              {TELEGRAM_CHANNELS.map((channel) => (
                <TouchableOpacity
                  key={channel.id}
                  style={styles.channelBtn}
                  onPress={() => handleOpenChannel(channel.url)}
                  activeOpacity={0.85}
                >
                  <View style={styles.channelIconBadge}>
                    <TelegramIcon size={34} />
                  </View>
                  <View style={styles.channelInfo}>
                    <ThemeText style={styles.channelTitle}>{channel.title}</ThemeText>
                    <ThemeText style={styles.channelHandle}>{channel.handle}</ThemeText>
                  </View>
                  <View style={styles.joinPill}>
                    <ThemeText style={styles.joinPillText}>Join</ThemeText>
                    <ExternalLink color="#FFFFFF" size={12} />
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.dontShowRow}
              onPress={() => {
                triggerLight();
                setDontShowAgain((prev) => !prev);
              }}
              activeOpacity={0.8}
            >
              <View style={[styles.checkbox, dontShowAgain && styles.checkboxChecked]}>
                {dontShowAgain && <Check color="#FFFFFF" size={12} />}
              </View>
              <ThemeText style={styles.dontShowText}>Don't show this again</ThemeText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.laterBtn}
              onPress={() => {
                triggerLight();
                onClose(dontShowAgain);
              }}
              activeOpacity={0.8}
            >
              <ThemeText style={styles.laterBtnText}>Maybe Later</ThemeText>
            </TouchableOpacity>
          </BlurView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 365,
    borderRadius: 28,
    overflow: 'hidden',
  },
  card: {
    width: '100%',
    borderRadius: 28,
    padding: 22,
    paddingTop: 26,
    alignItems: 'center',
    backgroundColor: 'rgba(15, 18, 26, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    overflow: 'hidden',
  },
  closeCircle: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#229ED9',
    borderWidth: 2,
    borderColor: 'rgba(56, 189, 248, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.28)',
    marginBottom: 10,
  },
  badgeText: {
    color: '#38BDF8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 18,
    paddingHorizontal: 6,
  },
  channelsList: {
    width: '100%',
    gap: 10,
    marginBottom: 16,
  },
  channelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    borderRadius: 999,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 10,
    gap: 10,
  },
  channelIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#229ED9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  channelInfo: {
    flex: 1,
  },
  channelTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  channelHandle: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  joinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  joinPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  dontShowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  dontShowText: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    fontWeight: '500',
  },
  laterBtn: {
    width: '100%',
    height: 44,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  laterBtnText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default TelegramJoinModal;
