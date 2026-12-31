import * as Haptics from 'expo-haptics';

const ignore = () => {};

/** Small physical feedback. Phones without a vibration motor simply do nothing. */
export const haptics = {
  select: () => void Haptics.selectionAsync().catch(ignore),
  tap: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore),
  success: () =>
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore),
  error: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(ignore),
};
