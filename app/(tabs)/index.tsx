import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Text, useWindowDimensions, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { fill, pickBubbles, pickVariant } from '@/src/core/copy/copy';
import { isLowHp } from '@/src/core/heal/heal';
import { HealCard } from '@/src/ui/heal/HealCard';
import { fromDateKey } from '@/src/core/dates';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { Card } from '@/src/ui/components/Card';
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
  const { fontScale, width } = useWindowDimensions();
  const [taps, setTaps] = useState(0);
  if (app.status === 'loading') return <Screen>{null}</Screen>;
  if (app.onboarded && app.settings.limitMinutes === null && !app.accessLost && !app.needsApps) return <Redirect href="/baseline" />;

  const hour = new Date().getHours();
  const date = fromDateKey(app.today);
  const t = homeText({ record: app.todayRecord, settings: app.settings, trend: app.trend, today: app.today });
  const bubbles = pickBubbles({ mood: app.mood, trend: app.trend.direction, roastOn: app.settings.roastOn });
  const hp = app.todayRecord?.hp ?? 100;
  const low = isLowHp(hp, app.healToday);
  const lines = low ? copy.heal.ask : bubbles;
  const start = lines.indexOf(pickVariant(lines, app.today));
  const suggestion = app.syncError ? null : app.limitSuggestion;
  const waiting = app.settings.pendingLimit;
  const bubble = suggestion !== null ? fill(copy.home.limitReview, { n: suggestion })
    : waiting && taps === 0 ? fill(copy.home.limitFromTomorrow, { n: waiting.minutes })
      : lines[(start + taps) % lines.length]!;
  const stackActions = fontScale > 1.3 || width < 360;
  const actionCell = stackActions ? undefined : { flex: 1 };
  const actions = suggestion !== null && (
    <View style={{ flexDirection: stackActions ? 'column' : 'row', gap: 8 }}>
      <View style={actionCell}><Button label={copy.home.limitAccept} onPress={() => void app.answerReview(true)} size="compact" /></View>
      <View style={actionCell}><Button label={copy.home.limitKeep} onPress={() => void app.answerReview(false)} variant="ghost" size="compact" /></View>
    </View>
  );
  const byApp = app.todayRecord?.usage.minutesByApp;
  const breakdown = byApp && Platform.OS !== 'android'
    ? [fill(copy.home.appUsage, { n: byApp.tiktok ?? 0, app: copy.home.appTiktok }), fill(copy.home.appUsage, { n: byApp.instagram ?? 0, app: copy.home.appInstagram })]
    : undefined;
  const showScore = !!app.todayRecord;
  const evening = app.now().getHours() >= 21;
  const showScene = showScore || suggestion !== null;
  const dark = showScore && isNightMood(app.mood);
  const palette = dark ? night : colors;
  const header = (
    <View style={{ paddingStart: 20, paddingEnd: 76, paddingBottom: 8 }}>
      <ScreenHeading style={[type.heading, { color: palette.ink }]}>{hour < 15 ? copy.home.greetingMorning : copy.home.greetingEvening}</ScreenHeading>
      <Text style={[type.caption, { color: dark ? palette.ink : palette.ink2 }]}>{`${copy.weekdaysLong[date.getDay()]} ${date.getDate()} ${copy.months[date.getMonth()]}`}</Text>
    </View>
  );

  return (
    <Screen bleed={showScene} background={palette.bg} paddingBottom={10}>
      {showScene ? (
        <Scene mood={app.mood} bubble={bubble} bubbleActions={actions} header={header} footer={showScore ? <HpBadge hp={hp} mood={app.mood} /> : undefined}>
          <Mascot mood={app.mood} size={196} accessibilityLabel={showScore ? fill(copy.a11y.mascot, { mood: copy.moods[app.mood], hp }) : copy.appName}
            accessibilityHint={suggestion === null ? copy.home.tapMascot : undefined}
            onPress={suggestion === null ? () => setTaps((n) => n + 1) : undefined} />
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
            <UsageBar title={copy.home.today} line={t.usageLine} pct={t.pct} limitMark={t.limitMark}
              measuringDay={t.measuringDay} limitLabel={t.limitLabel} breakdown={breakdown} dark={dark} />
          </>
        )}
        <HealCard log={app.healToday} low={low} dark={dark} onPlay={() => router.push('/heal')} onRest={() => router.push('/break')} />
        {showScore && evening && (
          <Card testID="evening-card" style={{ gap: 8, backgroundColor: palette.card, borderColor: palette.border }}>
            <Text style={[type.title, { color: palette.ink }]}>{copy.share.eveningTitle}</Text>
            <Text style={[type.body, { color: palette.ink2 }]}>{copy.share.eveningBody}</Text>
            <Button label={copy.share.homeButton} onPress={() => router.push('/share-day')} />
          </Card>
        )}
        {showScore && !evening && <Button label={copy.share.homeButton} variant="ghost" size="compact" onPress={() => router.push('/share-day')} />}
      </View>
    </Screen>
  );
}
