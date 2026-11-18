import type { ReactNode } from 'react';
import { ScrollView, type ColorValue } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';

export function Screen({ children, bleed = false, bottom = false, background = colors.bg, paddingBottom = 24 }: {
  children: ReactNode; scroll?: boolean; bleed?: boolean; bottom?: boolean; background?: ColorValue; paddingBottom?: number;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: background }} edges={bleed ? (bottom ? ['bottom'] : []) : (bottom ? ['top', 'bottom'] : ['top'])}>
      <ScrollView testID="screen-scroll" style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingBottom }}>{children}</ScrollView>
    </SafeAreaView>
  );
}
