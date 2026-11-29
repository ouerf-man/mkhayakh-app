import { useWindowDimensions, Pressable, Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { formatHp } from '../../core/copy/copy';
import { HEAL, healState } from '../../core/heal/heal';
import type { HealLog } from '../../core/types';
import { Sticker, type StickerName } from '../art';
import { colors, night, radius, type } from '../theme';

export function HealCard({ log, low, onPlay, onRest, dark = false }: {
  log: HealLog; low: boolean; onPlay(): void; onRest(): void; dark?: boolean;
}) {
  const { fontScale, width } = useWindowDimensions();
  const large = fontScale > 1.3 || width < 360;
  const { pointsToday, done } = healState(log);
  const palette = dark ? night : colors;
  const progress = formatHp(copy.heal.total, { n: pointsToday });
  const button = (label: string, reward: string, icon: StickerName, onPress: () => void, primary: boolean) => {
    const ring = primary && low;
    const ink = primary ? (dark ? night.bg : colors.card) : palette.ink;
    return (
      <View style={{ flex: 1 }}>
        {ring && <View testID="heal-play-ring" pointerEvents="none"
          style={{ position: 'absolute', top: -4, bottom: -4, start: -4, end: -4, borderWidth: 2, borderColor: palette.blue, borderRadius: radius.lg + 4 }} />}
        <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={formatHp(reward)} onPress={onPress}
          style={({ pressed }) => ({ flex: 1, flexDirection: 'row', minHeight: 76, padding: 10, alignItems: 'center', gap: 6,
            borderRadius: radius.lg, opacity: pressed ? 0.83 : 1, backgroundColor: primary ? palette.blue : palette.card })}>
          <Sticker name={icon} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={[type.cardTitle, { color: ink }]}>{label}</Text>
            <Text style={[type.label, { color: primary ? ink : palette.ink2 }]}>{formatHp(reward)}</Text>
          </View>
        </Pressable>
      </View>
    );
  };

  return (
    <View testID="heal-card" style={{ gap: 8 }}>
      {done ? (
        <>
          <View style={{ flexDirection: 'row', minHeight: 76, alignItems: 'center', gap: 10, borderRadius: radius.lg, padding: 12, backgroundColor: palette.card }}>
            <Sticker name="mechmoum" size={52} />
            <View style={{ flex: 1 }}>
              <Text style={[type.cardTitle, { color: palette.ink }]}>{copy.heal.done}</Text>
              <Text style={[type.label, { color: palette.ink2 }]}>{copy.heal.tomorrow}</Text>
            </View>
          </View>
          {/* Games stay open all day (D-071); only the HP they give is capped. */}
          <View style={{ flexDirection: 'row' }}>{button(copy.heal.play, copy.games.pickerFun, 'gym', onPlay, false)}</View>
        </>
      ) : (
        <View style={{ flexDirection: large ? 'column' : 'row', gap: 10 }}>
          {button(copy.heal.play, copy.heal.gameReward, 'gym', onPlay, true)}
          {button(copy.heal.rest, copy.heal.breakReward, 'tea', onRest, false)}
        </View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingHorizontal: 4 }}>
        <Text style={[type.label, { color: palette.ink2 }]}>{copy.heal.title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: 4 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {Array.from({ length: HEAL.maxGames }, (_, i) => {
              const portion = Math.max(0, Math.min(1, pointsToday / HEAL.gamePoints - i));
              return (
                <View key={i} style={{ width: 20, height: 6, borderRadius: 3, backgroundColor: palette.border, overflow: 'hidden' }}>
                  <View style={{ width: `${100 * portion}%`, height: 6, borderRadius: 3, backgroundColor: palette.blue }} />
                </View>
              );
            })}
          </View>
          <Text style={[type.label, { color: palette.ink2 }]}>{progress}</Text>
        </View>
      </View>
    </View>
  );
}
