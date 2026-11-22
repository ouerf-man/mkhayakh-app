import type { ComponentType } from 'react';
import { Platform, Text, View } from 'react-native';
import { copy } from '../../core/copy';
import type { AppUsageViewProps } from '../../platform/AppUsageView';
import { colors, radius, type } from '../theme';

/**
 * Today's minutes per app, drawn by the platform (iOS: Screen Time report, D-047; Android: RN rows).
 * Hidden when the platform has no view, or when it reports per-app minutes and there are none yet (D-052).
 * Android draws the rows from these minutes, so it also hides the card when the day has no record (D-050).
 */
export function AppUsageCard({ View: Usage, byApp }: { View: ComponentType<AppUsageViewProps> | null; byApp?: Record<string, number> }) {
  const empty = Object.keys(byApp ?? {}).length === 0;
  if (!Usage || (byApp && empty) || (Platform.OS === 'android' && empty)) return null;
  return (
    <View testID="app-usage" style={{ padding: 12, borderRadius: radius.lg, backgroundColor: colors.card, gap: 8 }}>
      <Text style={type.cardTitle}>{copy.home.byApp}</Text>
      <Usage dark={false} />
    </View>
  );
}
