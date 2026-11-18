import { useWindowDimensions, Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { fill, formatHp } from '../../core/copy/copy';
import { HEAL_THRESHOLD, type GameResult } from '../../core/games/rules';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { Mascot } from '../mascot/Mascot';
import { colors, fonts, radius, type } from '../theme';

export function GameResultView({ result, gained, capped, best, isNewBest, healedToday, onHome, onAgain }: {
  result: GameResult; gained: number; capped: boolean; best: number | null; isNewBest: boolean; healedToday: number; onHome(): void; onAgain(): void;
}) {
  const large = useWindowDimensions().fontScale > 1.3;
  const r = copy.games.result;
  const pill = gained > 0 ? formatHp(r.plus, { n: gained })
    : capped ? r.capped
    : fill(r.belowMin, { n: HEAL_THRESHOLD[result.game] });
  return (
    <Screen>
      <View style={{ flexGrow: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 40, paddingBottom: 32, gap: 14 }}>
        <View style={{ width: 240, height: 240, borderRadius: 120, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Mascot mood={gained > 0 ? 'happy' : 'ok'} size={190} accessibilityLabel={copy.appName} />
        </View>
        <Text style={[type.display, { textAlign: 'center' }]}>{gained > 0 ? r.healedTitle : r.playedTitle}</Text>
        <Text style={[type.body, { color: colors.ink2 }]}>{fill(r.line[result.game], { n: result.score })}</Text>
        <View style={{ paddingVertical: 10, paddingHorizontal: 22, borderRadius: radius.pill, backgroundColor: gained > 0 ? colors.blue : colors.blueSoft }}>
          <Text style={{ fontFamily: fonts.display, fontSize: gained > 0 ? 26 : 16, color: gained > 0 ? colors.card : colors.blue }}>{pill}</Text>
        </View>
        <View style={{ flexDirection: large ? 'column' : 'row', gap: 10, alignSelf: 'stretch' }}>
          <Card style={{ flex: 1, gap: 2 }}>
            <Text style={[type.caption, { color: colors.ink2 }]}>{isNewBest ? r.newBest : r.best}</Text>
            <Text style={type.bodyStrong}>{best ?? result.score}</Text>
          </Card>
          <Card style={{ flex: 1, gap: 2 }}>
            <Text style={[type.caption, { color: colors.ink2 }]}>{r.healedToday}</Text>
            <Text style={type.bodyStrong}>{formatHp(copy.heal.progress, { n: healedToday })}</Text>
          </Card>
        </View>
        <View style={{ flex: 1 }} />
        <Button label={r.home} onPress={onHome} />
        <Button variant="ghost" label={r.again} onPress={onAgain} />
      </View>
    </Screen>
  );
}
