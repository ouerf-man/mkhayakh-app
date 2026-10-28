import { View } from 'react-native';
import { colors, radius, space } from '../theme';

export function OnboardingProgress({ step }: { step: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: space.sm }}>
      {[0, 1, 2].map((i) => <View key={i} style={{ width: i === step ? 24 : 8, height: 8, borderRadius: radius.pill, backgroundColor: i === step ? colors.blue : colors.border }} />)}
    </View>
  );
}
