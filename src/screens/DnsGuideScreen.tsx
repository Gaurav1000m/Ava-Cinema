import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  Platform,
  StatusBar,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  ChevronLeft,
  ShieldCheck,
  Copy,
  Check,
  Settings,
  ArrowLeft,
} from 'lucide-react-native';
import ThemeText from '../components/ThemeText';
import { Colors } from '../constants/theme';
import { ADGUARD_DNS_HOST } from '../components/AdGuardDnsModal';
import { triggerLight, triggerSuccess } from '../utils/haptics';
import { safeGoBack } from '../utils/navigation';

const DnsGuideScreen = () => {
  const navigation = useNavigation<any>();
  const [copied, setCopied] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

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
    setTimeout(() => setCopied(false), 2200);
  };

  const handleOpenSettings = async () => {
    triggerLight();
    setStatusNote(null);

    if (Platform.OS === 'android') {
      try {
        await Linking.sendIntent('android.settings.WIRELESS_SETTINGS');
        return;
      } catch {
        try {
          await Linking.openSettings();
          return;
        } catch {
          setStatusNote('Open Settings → Network & internet → Private DNS on your phone.');
        }
      }
      return;
    }

    if (Platform.OS === 'ios') {
      try {
        await Linking.openSettings();
        return;
      } catch {
        setStatusNote('Open iOS Settings → Wi-Fi / VPN & Device Management to configure DNS.');
      }
      return;
    }

    setStatusNote('On your phone: Settings → Network & internet → Private DNS → dns.adguard.com');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Static In-Page Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backCircle}
            onPress={() => {
              triggerLight();
              safeGoBack(navigation);
            }}
            activeOpacity={0.85}
          >
            <ChevronLeft color="#FFF" size={22} />
          </TouchableOpacity>
          <ThemeText style={styles.pageTitle}>Private DNS Guide</ThemeText>
          <View style={{ width: 42 }} />
        </View>

        {/* Hero Banner */}
        <View style={styles.heroCard}>
          <View style={styles.shieldCircle}>
            <ShieldCheck color="#34C759" size={26} />
          </View>
          <ThemeText style={styles.heroTitle}>Ad-Free Streaming with AdGuard DNS</ThemeText>
          <ThemeText style={styles.heroSub}>
            Setting Private DNS blocks intrusive popup ads from third-party video servers and keeps playback smooth.
          </ThemeText>
        </View>

        {/* Copy Hostname */}
        <TouchableOpacity
          style={styles.dnsCopyBar}
          onPress={handleCopyDns}
          activeOpacity={0.85}
        >
          <View>
            <ThemeText style={styles.dnsLabel}>PRIVATE DNS HOSTNAME</ThemeText>
            <ThemeText style={styles.dnsValue}>{ADGUARD_DNS_HOST}</ThemeText>
          </View>
          <View style={[styles.copyPill, copied && styles.copyPillDone]}>
            {copied ? <Check color="#34C759" size={14} /> : <Copy color="#64D2FF" size={14} />}
            <ThemeText style={[styles.copyText, copied && { color: '#34C759' }]}>
              {copied ? 'Copied' : 'Copy'}
            </ThemeText>
          </View>
        </TouchableOpacity>

        {/* Screenshot Preview */}
        <ThemeText style={styles.sectionLabel}>SCREENSHOT GUIDE</ThemeText>
        <View style={styles.screenshotFrame}>
          <Image
            source={require('../../assets/adguard-dns-guide.png')}
            style={styles.guideImage}
            resizeMode="contain"
          />
        </View>

        {/* Step-by-Step Instructions */}
        <ThemeText style={styles.sectionLabel}>STEP-BY-STEP INSTRUCTIONS</ThemeText>
        <View style={styles.stepsCard}>
          <View style={styles.stepRow}>
            <View style={styles.stepNumCircle}>
              <ThemeText style={styles.stepNumText}>1</ThemeText>
            </View>
            <View style={styles.stepBody}>
              <ThemeText style={styles.stepTitle}>Open Private DNS Settings</ThemeText>
              <ThemeText style={styles.stepDesc}>
                Tap the button below or go to Settings → Network & internet (or Connections) → Private DNS.
              </ThemeText>
            </View>
          </View>

          <View style={styles.stepDivider} />

          <View style={styles.stepRow}>
            <View style={styles.stepNumCircle}>
              <ThemeText style={styles.stepNumText}>2</ThemeText>
            </View>
            <View style={styles.stepBody}>
              <ThemeText style={styles.stepTitle}>Select Private DNS provider hostname</ThemeText>
              <ThemeText style={styles.stepDesc}>
                Switch from Off or Automatic to the third option: Private DNS provider hostname.
              </ThemeText>
            </View>
          </View>

          <View style={styles.stepDivider} />

          <View style={styles.stepRow}>
            <View style={styles.stepNumCircle}>
              <ThemeText style={styles.stepNumText}>3</ThemeText>
            </View>
            <View style={styles.stepBody}>
              <ThemeText style={styles.stepTitle}>Paste dns.adguard.com & Save</ThemeText>
              <ThemeText style={styles.stepDesc}>
                Type <ThemeText style={styles.dnsInline}>{ADGUARD_DNS_HOST}</ThemeText> (exact spelling, no https://) and tap Save.
              </ThemeText>
            </View>
          </View>
        </View>

        {!!statusNote && (
          <View style={styles.noteBox}>
            <ThemeText style={styles.noteText}>{statusNote}</ThemeText>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={handleOpenSettings}
            activeOpacity={0.85}
          >
            <Settings color="#64D2FF" size={18} />
            <ThemeText style={styles.settingsBtnText}>Open Private DNS Settings</ThemeText>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backStreamBtn}
            onPress={() => {
              triggerLight();
              safeGoBack(navigation);
            }}
            activeOpacity={0.85}
          >
            <ArrowLeft color="#FFF" size={18} />
            <ThemeText style={styles.backStreamText}>Back to Stream</ThemeText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    marginBottom: 10,
  },
  backCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
  },
  heroCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 16,
  },
  shieldCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(52, 199, 89, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52, 199, 89, 0.32)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  heroTitle: {
    color: '#FFF',
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  dnsCopyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.28)',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 13,
    marginBottom: 20,
  },
  dnsLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  dnsValue: {
    color: '#FFF',
    fontSize: 16.5,
    fontWeight: '800',
    marginTop: 2,
  },
  copyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(100, 210, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(100, 210, 255, 0.3)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  copyPillDone: {
    backgroundColor: 'rgba(52, 199, 89, 0.16)',
    borderColor: 'rgba(52, 199, 89, 0.35)',
  },
  copyText: {
    color: '#64D2FF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  sectionLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginBottom: 10,
  },
  screenshotFrame: {
    width: '100%',
    aspectRatio: 900 / 620,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#0E1016',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    marginBottom: 20,
  },
  guideImage: {
    width: '100%',
    height: '100%',
  },
  stepsCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 20,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 4,
  },
  stepNumCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  stepNumText: {
    color: '#64D2FF',
    fontSize: 13,
    fontWeight: '800',
  },
  stepBody: {
    flex: 1,
  },
  stepTitle: {
    color: '#FFF',
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: 3,
  },
  stepDesc: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 19,
  },
  dnsInline: {
    color: '#64D2FF',
    fontWeight: '800',
  },
  stepDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginVertical: 12,
  },
  noteBox: {
    backgroundColor: 'rgba(100, 210, 255, 0.1)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(100, 210, 255, 0.25)',
    marginBottom: 16,
  },
  noteText: {
    color: '#9BE2FF',
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  actions: {
    gap: 12,
  },
  settingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(0, 122, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.35)',
    borderRadius: 999,
    paddingVertical: 15,
  },
  settingsBtnText: {
    color: '#64D2FF',
    fontSize: 15,
    fontWeight: '800',
  },
  backStreamBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingVertical: 15,
  },
  backStreamText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
});

export default DnsGuideScreen;
