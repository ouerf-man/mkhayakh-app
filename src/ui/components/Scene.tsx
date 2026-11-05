import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import type { Mood } from '../../core/types';
import { colors } from '../theme';

const SKY: Record<Mood, { sky: string; sea: string; night: boolean }> = {
  happy: { sky: colors.daySky, sea: colors.daySea, night: false },
  ok: { sky: colors.daySky, sea: colors.daySea, night: false },
  tired: { sky: colors.duskSky, sea: colors.duskSea, night: false },
  rotting: { sky: colors.nightSky, sea: colors.nightSea, night: true },
  yogurt: { sky: colors.nightSky, sea: colors.nightSea, night: true },
};
const NIGHT = { sky: colors.nightSky, sea: colors.nightSea, night: true };

export function Scene({ mood, hour, bubble, children }: { mood: Mood; hour: number; bubble?: ReactNode; children: ReactNode }) {
  const large = useWindowDimensions().fontScale > 1.3;
  const s = hour >= 23 || hour < 5 ? NIGHT : SKY[mood];
  return (
    <View style={{ minHeight: 290, paddingTop: large ? 290 : 0, paddingBottom: large ? 16 : 0, marginHorizontal: 20, borderRadius: 28, backgroundColor: colors.wall, overflow: 'hidden', alignItems: 'center' }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 22, width: 240, height: 250, borderWidth: 12, borderBottomWidth: 0, borderColor: colors.blue, borderTopStartRadius: 120, borderTopEndRadius: 120, backgroundColor: s.sky, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', bottom: 0, start: 0, end: 0, height: 56, backgroundColor: s.sea }} />
        {s.night && <View style={{ position: 'absolute', top: 30, end: 40, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.moon }} />}
      </View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 250, start: 30, end: 30, height: 14, borderRadius: 7, backgroundColor: colors.blueDark }} />
      <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={70} height={70} viewBox="0 0 70 70" style={{ position: 'absolute', top: 14, end: 10 }}>
        <Path d="M8 62 C20 40 30 30 52 14" stroke={colors.jasmineStem} strokeWidth={3} fill="none" strokeLinecap="round" />
        <G fill={colors.card} stroke={colors.border} strokeWidth={1}>
          <Circle cx={50} cy={14} r={7} /><Circle cx={34} cy={28} r={6} /><Circle cx={20} cy={44} r={6} />
        </G>
        <G fill={colors.sun}><Circle cx={50} cy={14} r={2} /><Circle cx={34} cy={28} r={2} /><Circle cx={20} cy={44} r={2} /></G>
      </Svg>
      <View style={{ position: 'absolute', top: 94 }}>{children}</View>
      {bubble}
    </View>
  );
}
