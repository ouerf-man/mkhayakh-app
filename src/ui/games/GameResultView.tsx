import { useWindowDimensions, Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { fill, formatHp } from '../../core/copy/copy';
import { formatClock } from '../../core/games/puzzleDaily';
import { HEAL_THRESHOLD, type GameResult } from '../../core/games/rules';
import { Button } from '../components/Button';
import { HpSticker } from '../components/HpBadge';
import { Scene, sheetStyle } from '../components/Scene';
import { Screen } from '../components/Screen';
import { StickerChip } from '../components/StickerChip';
import { Mascot } from '../mascot/Mascot';
import { colors, radius, type } from '../theme';
import { hoodTitle } from './HoodGame';
import { Stars } from './Stars';
import { teaTitle } from './TeaGame';

/** For the daily puzzles (D-048, D-067): the label of the next puzzle today (null = none left) and the time until tomorrow's. */
export interface HoodResultExtras { againLabel: string | null; nextIn: string; onShare(): void }

/** `full`: today's HP was already 100, so nothing could be added (D-061). */
export function GameResultView({ result, gained, capped, full = false, best, isNewBest, healedToday, onHome, onAgain, hood }: {
  result: GameResult; gained: number; capped: boolean; full?: boolean; best: number | null; isNewBest: boolean; healedToday: number; onHome(): void; onAgain(): void;
  hood?: HoodResultExtras;
}) {
  const { fontScale, width } = useWindowDimensions();
  const large = fontScale > 1.3 || width < 360;
  const r = copy.games.result;
  const mood = gained > 0 || full ? 'happy' : 'ok';
  const puzzle = result.hood ?? result.tea;
  const title = puzzle ? (result.tea ? teaTitle(puzzle.spec) : hoodTitle(puzzle.spec)) : '';
  const line = puzzle
    ? `${title} · ${fill(r.line[result.game], { n: formatClock(puzzle.solve.seconds) })} · ${puzzle.solve.hints === 0 ? copy.hood.noHint : fill(copy.hood.withHints, { n: puzzle.solve.hints })}`
    : `${copy.games.names[result.game]} · ${fill(r.line[result.game], { n: result.score })}`;
  const footer = (
    <View style={{ alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8 }}>
      {gained > 0 ? <HpSticker hp={gained} signed />
        : <Text style={[type.bodyStrong, { textAlign: 'center', padding: 6 }]}>{full ? copy.heal.full : capped ? r.capped : fill(r.belowMin, { n: HEAL_THRESHOLD[result.game] })}</Text>}
      <View style={{ paddingHorizontal: 9, paddingVertical: 3, backgroundColor: colors.card, borderRadius: radius.sm }}>
        <Text style={[type.label, { textAlign: 'center' }]}>{line}</Text>
      </View>
    </View>
  );
  return (
    <Screen bleed bottom paddingBottom={8}>
      <Scene mood={mood} variant="result" bubble={gained > 0 ? r.healedTitle : r.playedTitle} footer={footer}>
        <Mascot mood={mood} size={196} accessibilityLabel={copy.appName} />
      </Scene>
      <View style={[sheetStyle, { paddingHorizontal: 16, paddingTop: 26, gap: 12 }]}>
        {puzzle && <Stars n={puzzle.solve.stars} size={34} />}
        <View style={{ flexDirection: large ? 'column' : 'row', gap: 10 }}>
          {puzzle
            ? <StickerChip icon="medal" label={copy.hood.time} value={formatClock(puzzle.solve.seconds)} />
            : <StickerChip icon="medal" label={isNewBest ? r.newBest : r.best} value={String(best ?? result.score)} />}
          <StickerChip icon="mechmoum" label={r.healedToday} value={formatHp(copy.heal.total, { n: healedToday })} />
        </View>
        {puzzle && hood ? (
          <>
            <Button label={copy.hood.share} onPress={hood.onShare} />
            {!hood.againLabel && <Text style={[type.caption, { textAlign: 'center', color: colors.ink2 }]}>{fill(copy.hood.comeBack, { t: hood.nextIn })}</Text>}
            <View style={{ flexDirection: large ? 'column' : 'row', gap: 8 }}>
              <View style={{ flex: large ? 0 : 1 }}><Button variant="ghost" label={r.home} onPress={onHome} /></View>
              {hood.againLabel && <View style={{ flex: large ? 0 : 1 }}><Button variant="ghost" label={hood.againLabel} onPress={onAgain} /></View>}
            </View>
          </>
        ) : (
          <>
            <Button label={r.home} onPress={onHome} />
            <Button variant="ghost" label={r.again} onPress={onAgain} />
          </>
        )}
      </View>
    </Screen>
  );
}
