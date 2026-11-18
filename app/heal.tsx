import { useRouter } from 'expo-router';
import { useWindowDimensions, Pressable, Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { fill, formatHp } from '@/src/core/copy/copy';
import { GAME_IDS, suggestedGame } from '@/src/core/games/rules';
import { healState } from '@/src/core/heal/heal';
import type { GameId } from '@/src/core/types';
import { useApp } from '@/src/state/AppProvider';
import { Sticker } from '@/src/ui/art';
import { CloseButton } from '@/src/ui/components/CloseButton';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { GamePreview } from '@/src/ui/games/GamePreview';
import { colors, radius, type } from '@/src/ui/theme';

export default function HealPicker() {
  const { fontScale, width } = useWindowDimensions();
  const large = fontScale > 1.3 || width < 360;
  const router = useRouter();
  const app = useApp();
  const st = healState(app.healToday);
  const suggested = suggestedGame(app.today);
  const others = GAME_IDS.filter((game) => game !== suggested && game !== 'odd');

  const gameCard = (game: GameId, wide: boolean) => {
    const best = app.best[game];
    const picked = game === suggested;
    const side = wide && !large;
    const record = best === null ? copy.games.neverPlayed : fill(copy.games.best, { n: best });
    return (
      <Pressable key={game} accessibilityRole="button" accessibilityLabel={copy.games.names[game]}
        accessibilityHint={`${copy.games.blurbs[game]}. ${record}`} onPress={() => router.push(`/game/${game}`)}
        style={({ pressed }) => ({ flexBasis: large ? 'auto' : wide ? '100%' : '46%', flexGrow: large ? 0 : 1, flexDirection: side ? 'row' : 'column',
          gap: 8, padding: 10, alignItems: side ? 'center' : 'stretch', borderRadius: radius.lg,
          backgroundColor: pressed ? colors.blueSoft : colors.card, borderWidth: picked ? 2 : 1, borderColor: picked ? colors.blue : colors.border })}>
        <GamePreview game={game} side={side} />
        <View style={{ flexShrink: 1, flexGrow: side ? 1 : 0, gap: 2 }}>
          <Text style={type.cardTitle}>{copy.games.names[game]}</Text>
          <Text style={[type.label, { color: colors.ink2 }]}>{copy.games.blurbs[game]}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            {best !== null && <Sticker name="medal" size={22} />}
            <Text style={[type.label, { flexShrink: 1, color: best === null ? colors.ink2 : colors.ink }]}>{record}</Text>
          </View>
          {picked && (
            <View style={{ alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.sm, backgroundColor: colors.sun }}>
              <Text style={type.micro}>{copy.games.suggested}</Text>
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
          {gameCard(suggested, true)}
          {others.map((game) => gameCard(game, false))}
          {suggested !== 'odd' && gameCard('odd', true)}
        </View>
      </View>
    </Screen>
  );
}
