import { useRouter } from 'expo-router';
import { useWindowDimensions, Pressable, Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { fill, formatHp } from '@/src/core/copy/copy';
import { HOOD_EXTRAS_PER_DAY, nextHood, untilMidnight } from '@/src/core/games/hoodDaily';
import { healState } from '@/src/core/heal/heal';
import type { GameId } from '@/src/core/types';
import { useApp } from '@/src/state/AppProvider';
import { Sticker } from '@/src/ui/art';
import { CloseButton } from '@/src/ui/components/CloseButton';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { GamePreview } from '@/src/ui/games/GamePreview';
import { hoodTitle } from '@/src/ui/games/HoodGame';
import { Stars } from '@/src/ui/games/Stars';
import { colors, radius, type } from '@/src/ui/theme';

export default function HealPicker() {
  const { fontScale, width } = useWindowDimensions();
  const large = fontScale > 1.3 || width < 360;
  const router = useRouter();
  const app = useApp();
  const st = healState(app.healToday);
  // «مخاخ الحومة» is the daily puzzle and leads the list (D-048).
  const hoodNext = nextHood(app.hood, app.today);
  const hoodSolved = app.hood.day.date === app.today ? app.hood.day.daily : null;
  const extrasLeft = hoodSolved ? HOOD_EXTRAS_PER_DAY - app.hood.day.extras : 0;
  const hoodStatus = hoodSolved
    ? (extrasLeft > 1 ? fill(copy.hood.extrasMany, { n: extrasLeft }) : extrasLeft === 1 ? copy.hood.extrasOne
      : fill(copy.hood.comeBack, { t: fill(copy.hood.inTime, untilMidnight(new Date())) }))
    : hoodNext?.kind === 'starter' ? `${hoodTitle(hoodNext)} · ${fill(copy.hood.size, { n: hoodNext.size })}`
      : fill(copy.hood.size, { n: hoodNext?.size ?? 6 });
  const hoodBadge = !hoodSolved && hoodNext?.kind === 'daily' ? fill(copy.hood.daily, { n: hoodNext.number }) : null;

  const gameCard = (game: GameId, wide: boolean) => {
    const hood = game === 'hood';
    const best = app.best[game];
    const picked = hood;
    const side = wide && !large;
    const record = hood ? (hoodSolved ? `${copy.hood.solvedToday} · ${hoodStatus}` : hoodStatus)
      : best === null ? copy.games.neverPlayed : fill(copy.games.best, { n: best });
    const disabled = hood && hoodNext === null;
    return (
      <Pressable key={game} accessibilityRole="button" accessibilityLabel={copy.games.names[game]} accessibilityState={{ disabled }} disabled={disabled}
        accessibilityHint={`${copy.games.blurbs[game]}. ${record}`} onPress={() => router.push(`/game/${game}`)}
        style={({ pressed }) => ({ flexBasis: large ? 'auto' : wide ? '100%' : '46%', flexGrow: large ? 0 : 1, flexDirection: side ? 'row' : 'column',
          gap: 8, padding: 10, alignItems: side ? 'center' : 'stretch', borderRadius: radius.lg,
          backgroundColor: pressed ? colors.blueSoft : colors.card, borderWidth: picked ? 2 : 1, borderColor: picked ? colors.blue : colors.border })}>
        <GamePreview game={game} side={side} />
        <View style={{ flexShrink: 1, flexGrow: side ? 1 : 0, gap: 2 }}>
          <Text style={type.cardTitle}>{copy.games.names[game]}</Text>
          <Text style={[type.label, { color: colors.ink2 }]}>{copy.games.blurbs[game]}</Text>
          {hood ? (
            <>
              {hoodSolved && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Stars n={hoodSolved.stars} size={18} />
                  <Text style={[type.label, { color: colors.blue }]}>{copy.hood.solvedToday}</Text>
                </View>
              )}
              <Text style={[type.label, { color: colors.ink }]}>{hoodStatus}</Text>
              {hoodBadge && (
                <View style={{ alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.sm, backgroundColor: colors.sun }}>
                  <Text style={type.micro}>{hoodBadge}</Text>
                </View>
              )}
            </>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              {best !== null && <Sticker name="medal" size={22} />}
              <Text style={[type.label, { flexShrink: 1, color: best === null ? colors.ink2 : colors.ink }]}>{record}</Text>
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  return (
    <Screen bottom paddingBottom={8}>
      <View style={{ paddingHorizontal: 16, paddingTop: 14, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Sticker name="gym" size={44} />
          <ScreenHeading style={[type.heading, { flex: 1 }]}>{copy.games.pickerTitle}</ScreenHeading>
          <CloseButton onPress={() => router.back()} />
        </View>
        <Text style={[type.caption, { color: colors.ink2 }]}>
          {st.gamesLeft > 0 ? formatHp(copy.games.pickerLine, { n: st.gamesLeft }) : copy.games.pickerFun}
        </Text>
        <View style={{ flexDirection: large ? 'column' : 'row', flexWrap: large ? 'nowrap' : 'wrap', gap: 8 }}>
          {gameCard('hood', true)}
          {gameCard('focus', false)}
          {gameCard('memory', false)}
          {gameCard('odd', true)}
        </View>
      </View>
    </Screen>
  );
}
