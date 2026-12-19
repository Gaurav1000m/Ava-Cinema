import React, { useState } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { ArrowUpCircle, Sparkles } from 'lucide-react-native';
import ThemeText from './ThemeText';
import { Colors } from '../constants/theme';
import { AppUpdateInfo, applyOtaUpdate } from '../services/appUpdate';

interface AppUpdateModalProps {
  visible: boolean;
  updateInfo: AppUpdateInfo | null;
  onClose: () => void;
}

const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  visible,
  updateInfo,
  onClose,
}) => {
  const [updating, setUpdating] = useState(false);

  if (!updateInfo || !updateInfo.hasUpdate) return null;

  const handleUpdatePress = async () => {
    if (updateInfo.updateType === 'ota') {
      setUpdating(true);
      const ok = await applyOtaUpdate();
      setUpdating(false);
      if (!ok) {
        onClose();
      }
      return;
    }

    if (updateInfo.downloadUrl) {
      Linking.openURL(updateInfo.downloadUrl).catch(() => {});
    }
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <BlurView intensity={75} tint="dark" style={styles.card}>
          <View style={styles.iconCircle}>
            <ArrowUpCircle size={32} color={Colors.primary} />
          </View>

          <View style={styles.badge}>
            <Sparkles size={12} color="#64D2FF" />
            <ThemeText style={styles.badgeText}>NEW UPDATE AVAILABLE</ThemeText>
          </View>

          <ThemeText style={styles.title}>AVA Cinema v{updateInfo.latestVersion}</ThemeText>
          <ThemeText style={styles.versionRow}>
            Installed: v{updateInfo.currentVersion}  →  Latest: v{updateInfo.latestVersion}
          </ThemeText>

          <ThemeText style={styles.notes} numberOfLines={5}>
            {updateInfo.releaseNotes || 'Bug fixes, faster servers, and new features are ready.'}
          </ThemeText>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.updateBtn}
              onPress={handleUpdatePress}
              disabled={updating}
              activeOpacity={0.85}
            >
              {updating ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <ThemeText style={styles.updateBtnText}>
                  {updateInfo.updateType === 'ota' ? 'Install & Restart' : 'Update Now'}
                </ThemeText>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.laterBtn}
              onPress={onClose}
              disabled={updating}
              activeOpacity={0.8}
            >
              <ThemeText style={styles.laterBtnText}>Later</ThemeText>
            </TouchableOpacity>
          </View>
        </BlurView>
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
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    padding: 22,
    alignItems: 'center',
    backgroundColor: 'rgba(16, 18, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 122, 255, 0.16)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(100, 210, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(100, 210, 255, 0.3)',
    marginBottom: 10,
  },
  badgeText: {
    color: '#64D2FF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  title: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  versionRow: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 12,
  },
  notes: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 20,
  },
  actions: {
    width: '100%',
    gap: 10,
  },
  updateBtn: {
    width: '100%',
    height: 46,
    borderRadius: 999,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  updateBtnText: {
    color: '#FFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  laterBtn: {
    width: '100%',
    height: 42,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  laterBtnText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13.5,
    fontWeight: '700',
  },
});

export default AppUpdateModal;
