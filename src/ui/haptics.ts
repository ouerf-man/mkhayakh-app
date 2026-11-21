import * as Haptics from 'expo-haptics';

export const tapGood = () => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); };
export const tapSoft = () => { void Haptics.selectionAsync(); };
export const tapWin = () => { void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); };
export const tapBad = () => { void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); };
