import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { fill, pickBubbles, pickVariant } from '@/src/core/copy/copy';
import { isLowHp } from '@/src/core/heal/heal';
import { HealCard } from '@/src/ui/heal/HealCard';
import { fromDateKey } from '@/src/core/dates';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { HpBadge } from '@/src/ui/components/HpBadge';
import { Scene, sheetStyle } from '@/src/ui/components/Scene';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { TrendLine } from '@/src/ui/components/TrendLine';
import { UsageBar } from '@/src/ui/components/UsageBar';
import { homeText } from '@/src/ui/homeText';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, isNightMood, night, type } from '@/src/ui/theme';

export default function Home() {
  const router = useRouter();
  const app = useApp();
  const [taps, setTaps] = useState(0);
  if (app.status === 'loading') return <Screen>{null}</Screen>;

  const hour = new Date().getHours();
  const date = fromDateKey(app.today);
  const t = homeText({ record: app.todayRecord, settings: app.settings, trend: app.trend, today: app.today });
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
  const showScore = !(app.accessLost || app.needsApps || app.syncError) || !!app.todayRecord;
  const dark = showScore && isNightMood(app.mood);
  const palette = dark ? night : colors;
  const header = (
    <View style={{ paddingStart: 20, paddingEnd: 76, paddingBottom: 8 }}>
      <ScreenHeading style={[type.heading, { color: palette.ink }]}>{hour < 15 ? copy.home.greetingMorning : copy.home.greetingEvening}</ScreenHeading>
      <Text style={[type.caption, { color: dark ? palette.ink : palette.ink2 }]}>{`${copy.weekdaysLong[date.getDay()]} ${date.getDate()} ${copy.months[date.getMonth()]}`}</Text>
    </View>
  );

  return (
    <Screen bleed={showScore} background={palette.bg} paddingBottom={10}>
      {showScore ? (
        <Scene mood={app.mood} bubble={bubble} header={header} footer={<HpBadge hp={hp} mood={app.mood} />}>
          <Mascot mood={app.mood} size={196} accessibilityLabel={fill(copy.a11y.mascot, { mood: copy.moods[app.mood], hp })}
            accessibilityHint={copy.home.tapMascot} onPress={() => setTaps((n) => n + 1)} />
        </Scene>
      ) : header}
      <View style={[sheetStyle, { backgroundColor: palette.bg, paddingTop: 12, paddingHorizontal: 16, gap: 10 }]}>
        {app.accessLost && (
          <View style={{ padding: 14, borderRadius: 16, backgroundColor: colors.blueSoft, gap: 8 }}>
            <Text style={[type.caption, { color: colors.blue }]}>{copy.home.accessLost}</Text>
            <Button label={copy.home.regrant} onPress={() => router.push('/permissions')} />
          </View>
        )}
        {app.needsApps && <View style={{ gap: 8 }}><Text style={[type.body, { color: palette.ink }]}>{copy.recovery.apps}</Text><Button label={copy.recovery.pick} onPress={() => router.push('/pick-apps')} /></View>}
        {app.syncError && <View style={{ gap: 8 }}><Text style={[type.body, { color: palette.ink }]}>{copy.recovery.sync}</Text><Button label={copy.recovery.retry} onPress={() => void app.refresh()} /></View>}
        {showScore && (
          <>
            <TrendLine text={t.trendLine} up={t.trendUp} dark={dark} />
            <UsageBar title={copy.home.today} line={t.usageLine} pct={t.pct} limitMark={t.limitMark} breakdown={breakdown} dark={dark} />
          </>
        )}
        <HealCard log={app.healToday} low={low} dark={dark} onPlay={() => router.push('/heal')} onRest={() => router.push('/break')} />
      </View>
    </Screen>
  );
}
