import { useWindowDimensions, Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { fill, formatHp } from '../../core/copy/copy';
import { HEAL_THRESHOLD, type GameResult } from '../../core/games/rules';
import { Button } from '../components/Button';
import { HpSticker } from '../components/HpBadge';
import { Scene, sheetStyle } from '../components/Scene';
import { Screen } from '../components/Screen';
import { StickerChip } from '../components/StickerChip';
import { Mascot } from '../mascot/Mascot';
import { colors, radius, type } from '../theme';

export function GameResultView({ result, gained, capped, best, isNewBest, healedToday, onHome, onAgain }: {
  result: GameResult; gained: number; capped: boolean; best: number | null; isNewBest: boolean; healedToday: number; onHome(): void; onAgain(): void;
}) {
  const { fontScale, width } = useWindowDimensions();
  const large = fontScale > 1.3 || width < 360;
  const r = copy.games.result;
  const mood = gained > 0 ? 'happy' : 'ok';
  const footer = (
    <View style={{ alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8 }}>
      {gained > 0 ? <HpSticker hp={gained} signed />
        : <Text style={[type.bodyStrong, { textAlign: 'center', padding: 6 }]}>{capped ? r.capped : fill(r.belowMin, { n: HEAL_THRESHOLD[result.game] })}</Text>}
      <View style={{ paddingHorizontal: 9, paddingVertical: 3, backgroundColor: colors.card, borderRadius: radius.sm }}>
        <Text style={[type.label, { textAlign: 'center' }]}>{copy.games.names[result.game]} · {fill(r.line[result.game], { n: result.score })}</Text>
      </View>
    </View>
  );
  return (
    <Screen bleed bottom paddingBottom={8}>
      <Scene mood={mood} variant="result" bubble={gained > 0 ? r.healedTitle : r.playedTitle} footer={footer}>
        <Mascot mood={mood} size={196} accessibilityLabel={copy.appName} />
      </Scene>
      <View style={[sheetStyle, { paddingHorizontal: 16, paddingTop: 26, gap: 12 }]}>
        <View style={{ flexDirection: large ? 'column' : 'row', gap: 10 }}>
          <StickerChip icon="medal" label={isNewBest ? r.newBest : r.best} value={String(best ?? result.score)} />
          <StickerChip icon="mechmoum" label={r.healedToday} value={formatHp(copy.heal.progress, { n: healedToday })} />
        </View>
        <Button label={r.home} onPress={onHome} />
        <Button variant="ghost" label={r.again} onPress={onAgain} />
      </View>
    </Screen>
  );
}
