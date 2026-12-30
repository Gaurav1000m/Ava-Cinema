import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Linking,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Send, X, AlertCircle, CheckCircle2, MessageSquareWarning, User } from 'lucide-react-native';
import ThemeText from './ThemeText';
import { Colors } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import {
  sendIssueToTelegram,
  TELEGRAM_GROUP_URL,
} from '../services/telegramReport';
import { triggerLight, triggerSuccess } from '../utils/haptics';

const CATEGORIES = [
  'Playback / Server',
  'Audio / Subtitles',
  'Wrong Movie Info',
  'App Bug',
  'Other',
];

interface ReportIssueModalProps {
  visible: boolean;
  contextTitle?: string;
  reporterName?: string;
  onClose: () => void;
}

const ReportIssueModal: React.FC<ReportIssueModalProps> = ({
  visible,
  contextTitle,
  reporterName,
  onClose,
}) => {
  const { user } = useAuth();
  const [name, setName] = useState(reporterName || user?.displayName || '');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: 'success' | 'fallback' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (visible) {
      setStatus(null);
      setMessage('');
      setName(reporterName || user?.displayName || '');
    }
  }, [visible, reporterName, user?.displayName]);

  const handleSubmit = async () => {
    const trimmed = message.trim();
    if (!trimmed || submitting) return;

    triggerLight();
    setSubmitting(true);
    setStatus(null);

    const resolvedName = name.trim() || reporterName || user?.displayName || 'Anonymous';
    const res = await sendIssueToTelegram({
      category,
      message: trimmed,
      contextTitle,
      reporterName: resolvedName,
    });

    setSubmitting(false);

    if (res.postedDirectly) {
      triggerSuccess();
      setStatus({
        type: 'success',
        text: 'Your report has been posted to @gauravstudygroup.',
      });
      setMessage('');
      return;
    }

    // Fallback: open the Telegram group with pre-filled share text if bot token isn't configured
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(
      TELEGRAM_GROUP_URL
    )}&text=${encodeURIComponent(res.formattedText)}`;
    Linking.openURL(shareUrl).catch(() => {
      Linking.openURL(TELEGRAM_GROUP_URL).catch(() => {});
    });
    setStatus({
      type: 'fallback',
      text: 'Opening @gauravstudygroup in Telegram so you can send your report.',
    });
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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={styles.cardWrap}>
          <BlurView intensity={80} tint="dark" style={styles.card}>
            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                <View style={styles.iconBox}>
                  <MessageSquareWarning color="#FF453A" size={20} />
                </View>
                <View>
                  <ThemeText style={styles.title}>Report an Issue</ThemeText>
                  <ThemeText style={styles.subtitle}>Posts to @gauravstudygroup</ThemeText>
                </View>
              </View>

              <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.8}>
                <X color="rgba(255,255,255,0.75)" size={18} />
              </TouchableOpacity>
            </View>

            {!!contextTitle && (
              <View style={styles.contextBanner}>
                <ThemeText style={styles.contextLabel}>TITLE</ThemeText>
                <ThemeText style={styles.contextValue} numberOfLines={1}>
                  {contextTitle}
                </ThemeText>
              </View>
            )}

            <ThemeText style={styles.fieldLabel}>Your Name</ThemeText>
            <View style={styles.nameInputWrap}>
              <User color="rgba(255,255,255,0.45)" size={16} />
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Enter your name or username"
                placeholderTextColor="rgba(255,255,255,0.34)"
                style={styles.nameInput}
              />
            </View>

            <ThemeText style={styles.fieldLabel}>Issue Category</ThemeText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      triggerLight();
                      setCategory(cat);
                    }}
                    activeOpacity={0.8}
                  >
                    <ThemeText style={[styles.chipText, active && styles.chipTextActive]}>
                      {cat}
                    </ThemeText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <ThemeText style={styles.fieldLabel}>Describe the Issue</ThemeText>
            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder="Write what went wrong (e.g. server not loading, audio out of sync)..."
              placeholderTextColor="rgba(255,255,255,0.34)"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              style={styles.textArea}
            />

            {status && (
              <View
                style={[
                  styles.statusBox,
                  status.type === 'success' ? styles.statusSuccess : styles.statusInfo,
                ]}
              >
                {status.type === 'success' ? (
                  <CheckCircle2 color="#34C759" size={16} />
                ) : (
                  <AlertCircle color="#64D2FF" size={16} />
                )}
                <ThemeText style={styles.statusText}>{status.text}</ThemeText>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.submitBtn,
                (!message.trim() || submitting) && styles.submitBtnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={!message.trim() || submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <>
                  <Send color="#FFF" size={17} />
                  <ThemeText style={styles.submitBtnText}>Send Report</ThemeText>
                </>
              )}
            </TouchableOpacity>
          </BlurView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.74)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  card: {
    padding: 20,
    backgroundColor: 'rgba(12, 14, 20, 0.96)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 69, 58, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.28)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contextBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  contextLabel: {
    color: Colors.primary,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  contextValue: {
    flex: 1,
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
  fieldLabel: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  nameInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginBottom: 14,
  },
  nameInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 0,
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 14,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chipActive: {
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
    borderColor: Colors.primary,
  },
  chipText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12.5,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFF',
    fontWeight: '800',
  },
  textArea: {
    minHeight: 105,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 13,
    color: '#FFF',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    padding: 11,
    marginBottom: 14,
  },
  statusSuccess: {
    backgroundColor: 'rgba(52, 199, 89, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52, 199, 89, 0.3)',
  },
  statusInfo: {
    backgroundColor: 'rgba(100, 210, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(100, 210, 255, 0.28)',
  },
  statusText: {
    flex: 1,
    color: '#FFF',
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingVertical: 14,
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  submitBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
});

export default ReportIssueModal;
