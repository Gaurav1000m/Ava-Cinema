import React, { useState } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Pressable,
} from 'react-native';
import { ArrowUpRight, X, Check } from 'lucide-react-native';
import Svg, { Path, Circle, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import ThemeText from './ThemeText';
import { triggerLight, triggerSuccess } from '../utils/haptics';

export const TelegramIcon: React.FC<{ size?: number; color?: string; bare?: boolean }> = ({
  size = 20,
  bare = false,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Defs>
      <SvgLinearGradient id="tgOfficialGrad" x1="12" y1="0" x2="12" y2="24" gradientUnits="userSpaceOnUse">
        <Stop offset="0%" stopColor="#32B4F5" />
        <Stop offset="100%" stopColor="#1B92D1" />
      </SvgLinearGradient>
    </Defs>
    {!bare && <Circle cx="12" cy="12" r="12" fill="url(#tgOfficialGrad)" />}
    <Path
      d={
        bare
          ? 'M9.2 19.8l.36-5.2L19.1 5.98c.42-.38-.09-.56-.64-.23L6.68 13.18 1.6 11.58c-1.09-.31-1.1-1.07.25-1.61L21.6 2.34c.9-.41 1.77.22 1.42 1.6l-3.36 15.84c-.23 1.12-.91 1.4-1.85.88L12.7 16.9l-2.46 2.38c-.28.28-.52.52-1.04.52z'
          : 'M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z'
      }
      fill={bare ? 'url(#tgOfficialGrad)' : '#FFFFFF'}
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
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => {
                triggerLight();
                onClose(dontShowAgain);
              }}
              activeOpacity={0.8}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X color="rgba(255,255,255,0.85)" size={16} />
            </TouchableOpacity>

            <View style={styles.heroIconWrap}>
              <TelegramIcon size={46} bare />
            </View>

            <ThemeText style={styles.title}>Join Our Telegram</ThemeText>
            <ThemeText style={styles.subtitle}>
              Get latest movie updates and Live TV links.
            </ThemeText>

            <View style={styles.channelsList}>
              {TELEGRAM_CHANNELS.map((channel) => (
                <TouchableOpacity
                  key={channel.id}
                  style={styles.channelCard}
                  onPress={() => handleOpenChannel(channel.url)}
                  activeOpacity={0.82}
                >
                  <TelegramIcon size={26} bare />
                  <View style={styles.channelInfo}>
                    <ThemeText style={styles.channelTitle} numberOfLines={1}>
                      {channel.title}
                    </ThemeText>
                    <ThemeText style={styles.channelHandle} numberOfLines={1}>
                      {channel.handle}
                    </ThemeText>
                  </View>
                  <View style={styles.joinBtn}>
                    <ThemeText style={styles.joinBtnText}>Join</ThemeText>
                    <ArrowUpRight color="#FFFFFF" size={13} strokeWidth={2.4} />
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
                {dontShowAgain && <Check color="#FFFFFF" size={11} strokeWidth={3} />}
              </View>
              <ThemeText style={styles.dontShowText}>Don't show this again</ThemeText>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#26262B',
    backgroundColor: '#0B0B0D',
  },
  card: {
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 22,
    backgroundColor: '#0B0B0D',
    alignItems: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#1A1A1E',
    borderWidth: 1,
    borderColor: '#2A2A30',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  heroIconWrap: {
    marginBottom: 12,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  subtitle: {
    color: 'rgba(235,235,245,0.68)',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 18,
  },
  channelsList: {
    width: '100%',
    gap: 10,
    marginBottom: 16,
  },
  channelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#141418',
    borderWidth: 1,
    borderColor: '#26262C',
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
    color: 'rgba(235,235,245,0.58)',
    fontSize: 12,
    marginTop: 1,
  },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#229ED9',
  },
  joinBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  dontShowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 17,
    height: 17,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  checkboxChecked: {
    backgroundColor: '#229ED9',
    borderColor: '#7DD3FC',
  },
  dontShowText: {
    color: 'rgba(235,235,245,0.7)',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default TelegramJoinModal;
