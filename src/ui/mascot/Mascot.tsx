import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import type { Mood } from '../../core/types';
import { colors, moodColors } from '../theme';

const LOBES: [number, number, number][] = [[-28, -10, 22], [0, -22, 24], [28, -10, 22], [-20, 14, 22], [20, 14, 22]];
const DY: Record<Exclude<Mood, 'yogurt'>, number> = { happy: 0, ok: 0, tired: 3, rotting: 5 };
const FACE = colors.ink;
const ROT_FACE = colors.rotInk;

function Brain({ mood }: { mood: Exclude<Mood, 'yogurt'> }) {
  const { fill, stroke } = moodColors[mood];
  const dy = DY[mood];
  return (
    <>
      <G stroke={stroke} strokeWidth={5} fill={fill}>
        {LOBES.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y + dy} r={r} />)}
      </G>
      <G fill={fill}>
        {LOBES.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y + dy} r={r} />)}
        <Circle cx={0} cy={6 + dy} r={24} />
      </G>
      <Path d={`M0 ${-44 + dy} C-6 ${-30 + dy} 6 ${-22 + dy} 0 ${-12 + dy}`} stroke={stroke} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </>
  );
}

function Face({ mood, blink }: { mood: Mood; blink: boolean }) {
  switch (mood) {
    case 'happy':
      return (
        <>
          <Path d="M-38 -18 q8 -4 12 4 M30 -22 q6 4 2 10" stroke={moodColors.happy.stroke} strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d={blink ? "M-16 4h12M4 4h12" : "M-16 4q6 -8 12 0M4 4q6 -8 12 0"} stroke={FACE} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M-10 14 q10 11 20 0" stroke={FACE} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Circle cx={-22} cy={13} r={4} fill={colors.blush} />
          <Circle cx={22} cy={13} r={4} fill={colors.blush} />
          <Path d="M44 -42 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z M-50 -30 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill={colors.sun} />
        </>
      );
    case 'ok':
      return (
        <>
          {blink ? <Path d="M-14 3h8M6 3h8" stroke={FACE} strokeWidth={3} strokeLinecap="round" /> : (
            <><Circle cx={-10} cy={3} r={4} fill={FACE} /><Circle cx={10} cy={3} r={4} fill={FACE} /></>
          )}
          <Path d="M-8 15 q8 4 16 0" stroke={FACE} strokeWidth={3} fill="none" strokeLinecap="round" />
        </>
      );
    case 'tired':
      return (
        <>
          <Path d="M-17 4 h12 M5 4 h12" stroke={FACE} strokeWidth={3} strokeLinecap="round" />
          <Path d="M-16 9 q5 3 10 0 M6 9 q5 3 10 0" stroke={moodColors.tired.stroke} strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d="M-9 18 q4.5 -4 9 0 q4.5 4 9 0" stroke={FACE} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M36 -34 q6 9 0 13 q-6 -4 0 -13z" fill={colors.sweat} />
        </>
      );
    case 'rotting':
      return (
        <>
          <Circle cx={-24} cy={-14} r={5} fill={colors.rotSpot} />
          <Circle cx={26} cy={20} r={4} fill={colors.rotSpot} />
          <Circle cx={14} cy={-28} r={3} fill={colors.rotSpot} />
          <Path d="M-11 4 m-6 0 a6 6 0 1 1 6 6 a3.5 3.5 0 1 1 -3 -4" stroke={ROT_FACE} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <Path d="M11 4 m-6 0 a6 6 0 1 1 6 6 a3.5 3.5 0 1 1 -3 -4" stroke={ROT_FACE} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <Path d="M-10 22 l5 -4 5 4 5 -4 5 4" stroke={ROT_FACE} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={-48} cy={-36} r={2.5} fill={ROT_FACE} />
          <Circle cx={46} cy={-40} r={2.5} fill={ROT_FACE} />
          <Path d="M-52 -40 l-4 -3 M50 -44 l4 -3" stroke={ROT_FACE} strokeWidth={1.5} strokeLinecap="round" />
        </>
      );
    case 'yogurt':
      return (
        <>
          <Path d="M-17 2 l9 9 M-8 2 l-9 9 M8 2 l9 9 M17 2 l-9 9" stroke={colors.yogurtInk} strokeWidth={3} strokeLinecap="round" />
          <Path d="M-9 22 q9 -6 18 0" stroke={colors.yogurtInk} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M2 21 q3 10 8 2" fill={colors.blush} stroke={colors.yogurtInk} strokeWidth={1.5} />
        </>
      );
  }
}

function Yogurt() {
  const { fill, stroke } = moodColors.yogurt;
  return (
    <>
      <Ellipse cx={0} cy={54} rx={54} ry={10} fill={fill} />
      <Path
        d="M-46 0 C-50 -34 -22 -40 0 -38 C22 -40 50 -34 46 0 C44 20 40 34 32 48 q-4 8 -8 0 q-4 -14 -10 -6 q-6 14 -12 4 q-4 -10 -10 0 q-6 10 -10 -2 q-4 -12 -8 -2 q-4 6 -6 -4 C-40 30 -44 18 -46 0z"
        fill={fill} stroke={stroke} strokeWidth={4} strokeLinejoin="round"
      />
      <Path d="M0 -36 C-6 -24 6 -18 0 -8" stroke={stroke} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </>
  );
}

export function Mascot({ mood, size, onPress, accessibilityLabel, accessibilityHint, still }: {
  mood: Mood; size: number; onPress?: () => void; accessibilityLabel: string; accessibilityHint?: string; still?: boolean;
}) {
  const reduced = useReducedMotion();
  const [blink, setBlink] = useState(false);
  const breath = useSharedValue(1);
  const press = useSharedValue(1);

  useEffect(() => {
    if (still || reduced) { breath.value = 1; return; }
    breath.value = withRepeat(withTiming(1.03, { duration: 1600, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [still, reduced, breath]);

  useEffect(() => {
    if (still || reduced || (mood !== 'happy' && mood !== 'ok')) return;
    let open: ReturnType<typeof setTimeout>;
    let close: ReturnType<typeof setTimeout>;
    const queueBlink = () => {
      close = setTimeout(() => {
        setBlink(true);
        open = setTimeout(() => { setBlink(false); queueBlink(); }, 120);
      }, 3000 + 3000 * Math.random());
    };
    queueBlink();
    return () => { clearTimeout(open); clearTimeout(close); };
  }, [mood, still, reduced]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: breath.value * press.value }] }));

  const handlePress = () => {
    if (!reduced) press.value = withSequence(withTiming(0.92, { duration: 120 }), withSpring(1, { damping: 12, stiffness: 180 }));
    onPress?.();
  };

  const art = (
    <Animated.View style={[{ width: size, height: size }, style]} testID={`mascot-${mood}`}>
      <Svg width={size} height={size} viewBox="-64 -60 128 128">
        {mood === 'yogurt' ? <Yogurt /> : <Brain mood={mood} />}
        <Face mood={mood} blink={!still && !reduced && blink} />
      </Svg>
    </Animated.View>
  );
  if (!onPress) return <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>{art}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint} onPress={handlePress}>
      {art}
    </Pressable>
  );
}
