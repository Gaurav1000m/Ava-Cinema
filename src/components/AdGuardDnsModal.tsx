import React, { useState } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Platform,
  Pressable,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { BlurView } from 'expo-blur';
import {
  ShieldCheck,
  Settings,
  Copy,
  Check,
  Play,
  BookOpen,
  X,
} from 'lucide-react-native';
import ThemeText from './ThemeText';
import { Colors } from '../constants/theme';
import { triggerLight, triggerSuccess } from '../utils/haptics';

export const ADGUARD_DNS_HOST = 'dns.adguard.com';

interface AdGuardDnsModalProps {
  visible: boolean;
  onContinue: (dontShowAgain?: boolean) => void;
  onOpenGuide: () => void;
}

const AdGuardDnsModal: React.FC<AdGuardDnsModalProps> = ({
  visible,
  onContinue,
  onOpenGuide,
}) => {
  const [copied, setCopied] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  const handleCopyDns = async () => {
    triggerSuccess();
    try {
      await Clipboard.setStringAsync(ADGUARD_DNS_HOST);
    } catch {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(ADGUARD_DNS_HOST).catch(() => {});
      }
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenSettings = async () => {
    triggerLight();
    if (Platform.OS === 'android') {
      try {
        await Linking.sendIntent('android.settings.WIRELESS_SETTINGS');
        return;
      } catch {
        Linking.openSettings().catch(() => {});
      }
      return;
    }
    if (Platform.OS === 'ios') {
      Linking.openSettings().catch(() => {});
      return;
    }
    onOpenGuide();
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={() => onContinue(dontShowAgain)}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => onContinue(dontShowAgain)}
        />

        <View style={styles.cardWrap}>
          <BlurView intensity={80} tint="dark" style={styles.card}>
            <TouchableOpacity
              style={styles.closeCircle}
              onPress={() => onContinue(dontShowAgain)}
              activeOpacity={0.8}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X color="rgba(255,255,255,0.78)" size={17} />
            </TouchableOpacity>

            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                <View style={styles.shieldCircle}>
                  <ShieldCheck color="#34C759" size={20} />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemeText style={styles.title}>Enjoy Ad-Free Streaming</ThemeText>
                  <ThemeText style={styles.subtitle}>Block popups & boost player speed</ThemeText>
                </View>
              </View>
            </View>

            <ThemeText style={styles.messageText}>
              Turn on Private DNS with{' '}
              <ThemeText style={styles.dnsHighlight}>{ADGUARD_DNS_HOST}</ThemeText>{' '}
              to block server popups, prevent redirects, and stream without interruptions.
            </ThemeText>

            <TouchableOpacity
              style={styles.dnsCopyBar}
              onPress={handleCopyDns}
              activeOpacity={0.85}
            >
              <ThemeText style={styles.dnsValue}>{ADGUARD_DNS_HOST}</ThemeText>
              <View style={[styles.copyPill, copied && styles.copyPillDone]}>
                {copied ? <Check color="#34C759" size={13} /> : <Copy color="#64D2FF" size={13} />}
                <ThemeText style={[styles.copyText, copied && { color: '#34C759' }]}>
                  {copied ? 'Copied' : 'Copy'}
                </ThemeText>
              </View>
            </TouchableOpacity>

            <View style={styles.actions}>
              <View style={styles.secondaryRow}>
                <TouchableOpacity
                  style={styles.secondaryPill}
                  onPress={handleOpenSettings}
                  activeOpacity={0.85}
                >
                  <Settings color="#64D2FF" size={15} />
                  <ThemeText style={styles.secondaryText}>DNS Settings</ThemeText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryPill}
                  onPress={() => {
                    triggerLight();
                    onOpenGuide();
                  }}
                  activeOpacity={0.85}
                >
                  <BookOpen color="#FFF" size={15} />
                  <ThemeText style={[styles.secondaryText, { color: '#FFF' }]}>Full Guide</ThemeText>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.continueBtn}
                onPress={() => {
                  triggerLight();
                  onContinue(dontShowAgain);
                }}
                activeOpacity={0.85}
              >
                <Play color="#FFF" size={16} fill="#FFF" />
                <ThemeText style={styles.continueBtnText}>Continue to Stream</ThemeText>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dontShowRow}
                onPress={() => {
                  triggerLight();
                  setDontShowAgain((prev) => !prev);
                }}
                activeOpacity={0.8}
              >
                <View style={[styles.checkCircle, dontShowAgain && styles.checkCircleActive]}>
                  {dontShowAgain && <Check color="#FFF" size={11} strokeWidth={3} />}
                </View>
                <ThemeText style={styles.dontShowText}>Don't show again</ThemeText>
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  card: {
    padding: 18,
    backgroundColor: 'rgba(11, 13, 20, 0.96)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 42,
    marginBottom: 12,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  shieldCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(52, 199, 89, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52, 199, 89, 0.32)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    color: '#FFF',
    fontSize: 16.5,
    fontWeight: '800',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
  },
  closeCircle: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageText: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 13.5,
    lineHeight: 19,
    marginBottom: 12,
  },
  dnsHighlight: {
    color: '#64D2FF',
    fontWeight: '800',
  },
  dnsCopyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.28)',
    borderRadius: 999,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 7,
    marginBottom: 14,
  },
  dnsValue: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
  copyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(100, 210, 255, 0.15)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  copyPillDone: {
    backgroundColor: 'rgba(52, 199, 89, 0.16)',
  },
  copyText: {
    color: '#64D2FF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  actions: {
    gap: 10,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    paddingVertical: 11,
  },
  secondaryText: {
    color: '#64D2FF',
    fontSize: 13,
    fontWeight: '700',
  },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingVertical: 13,
  },
  continueBtnText: {
    color: '#FFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  dontShowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  checkCircle: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkCircleActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dontShowText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default AdGuardDnsModal;
