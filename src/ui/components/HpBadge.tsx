import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { copy } from '../../core/copy';
import { formatHp } from '../../core/copy/copy';
import type { Mood } from '../../core/types';
import { colors, moodColors, radius, terrace, type } from '../theme';

const outline = [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]] as const;
const numberStyle = { color: colors.blue, writingDirection: 'ltr', textAlign: 'center' } as const;

export function HpSticker({ hp, signed = false, compact = false, testID }: {
  hp: number; signed?: boolean; compact?: boolean; testID?: string;
}) {
  const reduced = useReducedMotion();
  const [counter] = useState(() => new Animated.Value(hp));
  const [value, setValue] = useState(hp);

  useEffect(() => {
    if (reduced) {
      counter.setValue(hp);
      return;
    }
    const listener = counter.addListener(({ value }) => setValue(Math.round(value)));
    const animation = Animated.timing(counter, { toValue: hp, useNativeDriver: false, duration: 500, easing: Easing.out(Easing.cubic) });
    animation.start();
    return () => { animation.stop(); counter.removeListener(listener); };
  }, [counter, hp, reduced]);

  const displayed = reduced ? hp : value;
  const size = compact ? type.hpCompact : type.hp;
  const style = [size, numberStyle] as const;
  const label = (points: number) => signed ? formatHp(copy.games.result.plus, { n: points }) : `${points} ${copy.hp}`;
  const [number, end] = label(displayed).split(copy.hp);
  const text = (color: string) => <>{number}<Text style={[type.hpUnit, { color, writingDirection: 'ltr' }]}>{copy.hp}{end}</Text></>;
  // Baloo needs a taller native line box. Reclaim the extra space below its baseline.
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label(hp)} style={{ alignSelf: 'center', marginBottom: compact ? -10 : -20 }}>
      {outline.map(([x, y]) => (
        <Text key={`${x}:${y}`} maxFontSizeMultiplier={1.25} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={[style, StyleSheet.absoluteFill,
            { color: colors.card, transform: [{ translateX: x }, { translateY: y }] }]}>
          {text(colors.card)}
        </Text>
      ))}
      <Text maxFontSizeMultiplier={1.25} testID={testID}
        style={[style,
          { textShadowColor: terrace.shadow, textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 6 }]}>
        {text(colors.blue)}
      </Text>
    </View>
  );
}

export function MoodChip({ mood }: { mood: Mood }) {
  return (
    <View style={{ alignSelf: 'center', maxWidth: '100%', backgroundColor: colors.card, borderRadius: radius.sm, paddingHorizontal: 9, paddingVertical: 2 }}>
      <Text style={type.micro}>{copy.moods[mood]}</Text>
    </View>
  );
}

export function HpBadge({ hp, mood }: { hp: number; mood: Mood }) {
  const { fill, stroke } = moodColors[mood];
  return (
    <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
      <HpSticker hp={hp} testID="hp-value" />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 8 }}>
        <View style={{ width: 150, height: 16, borderRadius: radius.pill, backgroundColor: colors.card, padding: 3 }}>
          <View style={{ height: '100%', borderRadius: radius.pill, backgroundColor: fill, width: `${hp}%`, borderColor: stroke, borderWidth: hp > 0 ? 1.5 : 0 }} />
        </View>
        <MoodChip mood={mood} />
      </View>
    </View>
  );
}
