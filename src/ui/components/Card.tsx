import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import { colors, radius } from '../theme';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return (
    <View style={[{ backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: 16 }, style]}>
      {children}
    </View>
  );
}
