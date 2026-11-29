import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Animated, Text, type ColorValue, type TextProps } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

export function ScreenHeading(props: TextProps) {
  return <Text {...props} accessibilityRole="header" maxFontSizeMultiplier={2} />;
}

/** Lets a child that owns a drag (the «مخاخ الحومة» board) stop the screen scrolling while a finger is on it.
 * The JS responder alone can't: iOS's native scroll pan still wins a vertical drag. */
const ScrollLock = createContext<(locked: boolean) => void>(() => undefined);
export const useScrollLock = () => useContext(ScrollLock);

export function Screen({ children, bleed = false, bottom = false, background = colors.bg, paddingBottom = 24 }: {
  children: ReactNode; scroll?: boolean; bleed?: boolean; bottom?: boolean; background?: ColorValue; paddingBottom?: number;
}) {
  const { top } = useSafeAreaInsets();
  const [offset] = useState(() => new Animated.Value(0));
  const [locked, setLocked] = useState(false);
  const lock = useMemo(() => (on: boolean) => setLocked(on), []);
  const scrim = offset.interpolate({ inputRange: [0, 24], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: background }} edges={bleed ? (bottom ? ['bottom'] : []) : (bottom ? ['top', 'bottom'] : ['top'])}>
      <Animated.ScrollView testID="screen-scroll" style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingBottom }}
        scrollEventThrottle={16} scrollEnabled={!locked}
        onScroll={bleed ? Animated.event([{ nativeEvent: { contentOffset: { y: offset } } }], { useNativeDriver: true }) : undefined}>
        <ScrollLock.Provider value={lock}>{children}</ScrollLock.Provider>
      </Animated.ScrollView>
      {bleed && top > 0 && (
        <Animated.View pointerEvents="none" style={{
          position: 'absolute', top: 0, start: 0, end: 0, height: top, backgroundColor: background, opacity: scrim,
        }} />
      )}
    </SafeAreaView>
  );
}
