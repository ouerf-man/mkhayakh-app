import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { fill, formatHp, pickVariant } from '@/src/core/copy/copy';
import { healState, isFullHp } from '@/src/core/heal/heal';
import { useApp } from '@/src/state/AppProvider';
import { Sticker } from '@/src/ui/art';
import { Button } from '@/src/ui/components/Button';
import { CloseButton } from '@/src/ui/components/CloseButton';
import { HpSticker } from '@/src/ui/components/HpBadge';
import { Scene, sheetStyle } from '@/src/ui/components/Scene';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { useCountdown } from '@/src/ui/games/useCountdown';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, radius, type } from '@/src/ui/theme';

const WAIT_S = 10;

function Countdown({ onReady }: { onReady(): void }) {
  const { left } = useCountdown(WAIT_S, { onEnd: onReady });
  return <Text style={[type.caption, { color: colors.ink2 }]}>{fill(copy.breaks.timer, { n: left })}</Text>;
}

export default function BreakScreen() {
  return <SafeAreaProvider><BreakContent /></SafeAreaProvider>;
}

function BreakContent() {
  const router = useRouter();
  const app = useApp();
  const tips = copy.breaks.tips;
  const [tip, setTip] = useState(() => tips.indexOf(pickVariant(tips, `${app.today}:break`)));
  const [round, setRound] = useState(0);
  const [ready, setReady] = useState(false);
  const [gained, setGained] = useState<number | null>(null);
  const claimed = useRef(false);
  // At 100 HP a break heals nothing, so the button promises no HP (D-061).
  const full = isFullHp(app.todayRecord?.hp);

  const swap = () => { setTip((t) => (t + 1) % tips.length); setReady(false); setRound((r) => r + 1); };
  const done = async () => {
    if (!ready || claimed.current) return;
    claimed.current = true;
    setGained(full ? 0 : await app.heal('break'));
  };

  if (gained !== null) {
    return (
      <Screen bleed bottom paddingBottom={8}>
        <Scene mood="happy" variant="result" bubble={copy.breaks.thanks}
          footer={gained > 0 ? <HpSticker hp={gained} signed /> : undefined}>
          <Mascot mood="happy" size={196} accessibilityLabel={copy.appName} />
        </Scene>
        <View style={[sheetStyle, { padding: 16, alignItems: 'center', gap: 12 }]}>
          {gained === 0 && <Text style={type.title}>{full ? copy.heal.full : copy.breaks.capped}</Text>}
          <Text style={[type.caption, { color: colors.ink2 }]}>{formatHp(copy.heal.progress, { n: healState(app.healToday).pointsToday })}</Text>
          <Button label={copy.games.result.home} onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen bleed bottom paddingBottom={8}>
      <Scene mood="ok" variant="break" bubble={copy.breaks.bubble}
        header={<View style={{ alignItems: 'flex-end', paddingHorizontal: 16, paddingTop: 6 }}><CloseButton onPress={() => router.back()} /></View>}>
        <Mascot mood="ok" size={176} accessibilityLabel={copy.appName} />
      </Scene>
      <View style={[sheetStyle, { paddingHorizontal: 16, paddingTop: 14, gap: 10 }]}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <ScreenHeading style={type.title}>{copy.breaks.title}</ScreenHeading>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 }}>
            <Sticker name="hourglass" size={28} />
            {ready ? <Text style={[type.caption, { color: colors.ink2, flexShrink: 1 }]}>{copy.breaks.timerDone}</Text>
              : <Countdown key={round} onReady={() => setReady(true)} />}
          </View>
        </View>
        <Text style={[type.caption, { color: colors.ink2 }]}>{copy.breaks.intro}</Text>
        <View style={{ padding: 18, borderRadius: radius.lg, backgroundColor: colors.card }}>
          <Text style={[type.tip, { textAlign: 'center' }]}>{tips[tip]}</Text>
        </View>
        <Button label={full ? copy.breaks.doneFull : formatHp(copy.breaks.done)} disabled={!ready} onPress={done} />
        <Button variant="ghost" label={copy.breaks.swap} onPress={swap} />
      </View>
    </Screen>
  );
}
