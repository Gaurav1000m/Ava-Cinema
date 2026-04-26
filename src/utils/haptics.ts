import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Trigger a light haptic feedback (Success/Interaction)
 */
export const triggerLight = () => {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};

/**
 * Trigger a medium haptic feedback (Heavy interaction)
 */
export const triggerMedium = () => {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
};

/**
 * Trigger a success haptic notification
 */
export const triggerSuccess = () => {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
};

/**
 * Trigger an error haptic notification
 */
export const triggerError = () => {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
};

/**
 * Trigger a selection haptic (Toggle/Switch)
 */
export const triggerSelection = () => {
  if (Platform.OS === 'web') return;
  Haptics.selectionAsync();
};
