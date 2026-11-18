import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { copy } from '@/src/core/copy';
import { formatHp, pickVariant } from '@/src/core/copy/copy';
import { healState } from '@/src/core/heal/heal';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { Card } from '@/src/ui/components/Card';
import { Screen } from '@/src/ui/components/Screen';
import { useCountdown } from '@/src/ui/games/useCountdown';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, fonts, radius, type } from '@/src/ui/theme';

const WAIT_S = 10;

function Countdown({ onReady }: { onReady(): void }) {
  const { left } = useCountdown(WAIT_S, { onEnd: onReady });
  return <Text style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 52, color: colors.ink2 }}>{left}</Text>;
}

export default function BreakScreen() {
  return <SafeAreaProvider><BreakContent /></SafeAreaProvider>;
}

function BreakContent() {
  const router = useRouter();
  const app = useApp();
  const tips = copy.breaks.tips;
  const [tip, setTip] = useState(() => tips.indexOf(pickVariant(tips, `${app.today}:break`)));
  const [round, setRound] = useState(0); // restarts the countdown when the tip changes
  const [ready, setReady] = useState(false);
  const [gained, setGained] = useState<number | null>(null);
  const claimed = useRef(false);

  const swap = () => { setTip((t) => (t + 1) % tips.length); setReady(false); setRound((r) => r + 1); };
  const done = async () => {
    if (!ready || claimed.current) return;
    claimed.current = true;
    setGained(await app.heal('break'));
  };

  if (gained !== null) {
    return (
      <Screen>
        <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 24 }}>
          <Mascot mood="happy" size={200} accessibilityLabel={copy.appName} />
          <Text style={type.display}>{copy.breaks.thanks}</Text>
          <Text style={[type.title, { color: colors.blue }]}>{gained > 0 ? formatHp(copy.games.result.plus, { n: gained }) : copy.breaks.capped}</Text>
          <Text style={[type.caption, { color: colors.ink2 }]}>{formatHp(copy.heal.progress, { n: healState(app.healToday).pointsToday })}</Text>
          <Button label={copy.games.result.home} onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ flexGrow: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32, gap: 16 }}>
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={copy.games.close} onPress={() => router.back()}
            style={{ width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
            <Text allowFontScaling={false} style={{ color: colors.ink2, fontSize: 24 }}>×</Text>
          </Pressable>
          <Text style={[type.display, { fontSize: 26, lineHeight: 32, flex: 1, textAlign: 'center' }]}>{copy.breaks.title}</Text>
          <View style={{ width: 44 }} />
        </View>
        <Mascot mood="ok" size={170} accessibilityLabel={copy.appName} />
        <Text style={[type.body, { color: colors.ink2 }]}>{copy.breaks.intro}</Text>
        <Card style={{ alignSelf: 'stretch', alignItems: 'center', gap: 12, paddingVertical: 22 }}>
          <View style={{ width: 56, height: 56, borderRadius: radius.pill, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke={colors.blue} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M5 21c.5-4.5 2.5-8 7-10 M9 18c6.218 0 10.5-3.288 11-12V4h-4.014c-9 0-11.986 4-12 9 0 1 0 3 2 5h3z" />
            </Svg>
          </View>
          <Text style={[type.title, { fontSize: 26, lineHeight: 34, textAlign: 'center' }]}>{tips[tip]}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={copy.breaks.swap} onPress={swap} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }}>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.blue }}>{copy.breaks.swap}</Text>
          </Pressable>
        </Card>
        <View style={{ flex: 1 }} />
        {ready
          ? <Text style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 52, color: colors.blue }}>{copy.breaks.ready}</Text>
          : <Countdown key={round} onReady={() => setReady(true)} />}
        <Pressable accessibilityRole="button" accessibilityLabel={formatHp(copy.breaks.done)} accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={done}
          style={{ alignSelf: 'stretch', minHeight: 56, paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', backgroundColor: ready ? colors.blue : colors.border }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 18, textAlign: 'center', color: ready ? colors.card : colors.ink2 }}>{formatHp(copy.breaks.done)}</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
