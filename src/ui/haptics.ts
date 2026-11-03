import * as Haptics from 'expo-haptics';

export const tapGood = () => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); };
export const tapBad = () => { void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); };
