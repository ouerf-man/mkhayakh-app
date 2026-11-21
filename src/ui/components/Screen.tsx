import { useState, type ReactNode } from 'react';
import { Animated, Text, type ColorValue, type TextProps } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

export function ScreenHeading(props: TextProps) {
  return <Text {...props} accessibilityRole="header" maxFontSizeMultiplier={2} />;
}

export function Screen({ children, bleed = false, bottom = false, background = colors.bg, paddingBottom = 24, scrollEnabled = true }: {
  children: ReactNode; scroll?: boolean; bleed?: boolean; bottom?: boolean; background?: ColorValue; paddingBottom?: number; scrollEnabled?: boolean;
}) {
  const { top } = useSafeAreaInsets();
  const [offset] = useState(() => new Animated.Value(0));
  const scrim = offset.interpolate({ inputRange: [0, 24], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: background }} edges={bleed ? (bottom ? ['bottom'] : []) : (bottom ? ['top', 'bottom'] : ['top'])}>
      <Animated.ScrollView testID="screen-scroll" style={{ flex: 1 }} scrollEnabled={scrollEnabled} contentContainerStyle={{ flexGrow: 1, paddingBottom }}
        scrollEventThrottle={16}
        onScroll={bleed ? Animated.event([{ nativeEvent: { contentOffset: { y: offset } } }], { useNativeDriver: true }) : undefined}>
        {children}
      </Animated.ScrollView>
      {bleed && top > 0 && (
        <Animated.View pointerEvents="none" style={{
          position: 'absolute', top: 0, start: 0, end: 0, height: top, backgroundColor: background, opacity: scrim,
        }} />
      )}
    </SafeAreaView>
  );
}
