import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { fill, pickBubbles, pickVariant } from '@/src/core/copy/copy';
import { isLowHp } from '@/src/core/heal/heal';
import { HealCard } from '@/src/ui/heal/HealCard';
import { fromDateKey } from '@/src/core/dates';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { HpBadge } from '@/src/ui/components/HpBadge';
import { Scene } from '@/src/ui/components/Scene';
import { Screen } from '@/src/ui/components/Screen';
import { SpeechBubble } from '@/src/ui/components/SpeechBubble';
import { TabIcon } from '@/src/ui/components/TabIcon';
import { UsageBar } from '@/src/ui/components/UsageBar';
import { homeText } from '@/src/ui/homeText';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

export default function Home() {
  const router = useRouter();
  const app = useApp();
  const [taps, setTaps] = useState(0);
  if (app.status === 'loading') return <Screen>{null}</Screen>;

  const hour = new Date().getHours();
  const date = fromDateKey(app.today);
  const t = homeText({ record: app.todayRecord, settings: app.settings, trend: app.trend, today: app.today });
  // Same tone rule as notifications: never roast someone improving (D-007, spec §7)
  const bubbles = pickBubbles({ mood: app.mood, trend: app.trend.direction, roastOn: app.settings.roastOn });
  const hp = app.todayRecord?.hp ?? 100;
  const low = isLowHp(hp, app.healToday);
  const lines = low ? copy.heal.ask : bubbles;
  const start = lines.indexOf(pickVariant(lines, app.today));
  const bubble = lines[(start + taps) % lines.length]!;
  const byApp = app.todayRecord?.usage.minutesByApp;
  const breakdown = byApp
    ? [fill(copy.home.appUsage, { n: byApp.tiktok ?? 0, app: copy.home.appTiktok }), fill(copy.home.appUsage, { n: byApp.instagram ?? 0, app: copy.home.appInstagram })]
    : undefined;

  return (
    <Screen scroll>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>
        <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.display, { fontSize: 26, lineHeight: 32 }]}>{hour < 15 ? copy.home.greetingMorning : copy.home.greetingEvening}</Text>
        <Text style={[type.caption, { color: colors.ink2 }]}>{`${copy.weekdaysLong[date.getDay()]} ${date.getDate()} ${copy.months[date.getMonth()]}`}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={copy.tabs.settings} onPress={() => router.push('/(tabs)/settings')} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }}>
          <TabIcon name="settings" color={colors.ink2} size={22} />
        </Pressable>
      </View>
      {app.accessLost && (
        <View style={{ marginHorizontal: 20, marginBottom: 8, padding: 14, borderRadius: 16, backgroundColor: colors.blueSoft, gap: 8 }}>
          <Text style={[type.caption, { color: colors.blue }]}>{copy.home.accessLost}</Text>
          <Button label={copy.home.regrant} onPress={() => router.push('/permissions')} />
        </View>
      )}
      {app.needsApps && <View style={{ margin: 20, gap: 8 }}><Text style={type.body}>{copy.recovery.apps}</Text><Button label={copy.recovery.pick} onPress={() => router.push('/pick-apps')} /></View>}
      {app.syncError && <View style={{ margin: 20, gap: 8 }}><Text style={type.body}>{copy.recovery.sync}</Text><Button label={copy.recovery.retry} onPress={() => void app.refresh()} /></View>}
      {(!(app.accessLost || app.needsApps || app.syncError) || app.todayRecord) && <>
      <Scene mood={app.mood} hour={hour} bubble={<SpeechBubble text={bubble} />}>
        <Mascot mood={app.mood} size={170} accessibilityLabel={fill(copy.a11y.mascot, { mood: copy.moods[app.mood], hp })} accessibilityHint={copy.home.tapMascot} onPress={() => setTaps((n) => n + 1)} />
      </Scene>
      <HpBadge hp={hp} mood={app.mood} />
      <Text style={[type.caption, { fontSize: 15, paddingHorizontal: 24, color: t.trendUp === false ? colors.pinkDeep : colors.blue }]}>{t.trendLine}</Text>
      <UsageBar title={copy.home.today} line={t.usageLine} pct={t.pct} over={t.over} breakdown={breakdown} />
      </>}
      <HealCard log={app.healToday} low={low} onPlay={() => router.push('/heal')} onRest={() => router.push('/break')} />
    </Screen>
  );
}
