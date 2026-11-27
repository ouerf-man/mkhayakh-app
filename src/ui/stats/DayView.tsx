import type { ComponentType } from 'react';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { streaks } from '../../core/insights/insights';
import { tips } from '../../core/insights/tips';
import { hpParts, hpReceipt } from '../../core/score/score';
import type { AppUsageViewProps } from '../../platform/AppUsageView';
import { useApp } from '../../state/AppProvider';
import { Button } from '../components/Button';
import { type } from '../theme';
import { AppUsageCard } from './AppUsageCard';
import { ChipRows, type Chip } from './ChipRows';
import { HpReceipt } from './HpReceipt';
import { TipCard } from './TipCard';
import { tipText } from './tipText';

/** The «اليوم» stats view (D-052): minutes, per-app card, HP receipt, chips and one tip. */
export function DayView({ AppUsageView, large }: { AppUsageView: ComponentType<AppUsageViewProps> | null; large: boolean }) {
  const router = useRouter();
  const app = useApp();
  const r = app.todayRecord;
  if (!r) return null;
  const { usage, taps } = r;
  const lines = hpReceipt(hpParts(usage, taps, r.limitMinutes, r.heal, app.settings.extraTapsPerDay), r.hp);
  const c = copy.stats.chips;
  const chips: Chip[] = [];
  if (taps.back + taps.extra > 0) chips.push({ key: 'shield', icon: 'lock', label: c.shield, value: fill(c.shieldValue, { back: taps.back, extra: taps.extra }) });
  if (usage.nightMinutes > 0) chips.push({ key: 'night', icon: 'hourglass', label: c.night, value: fill(c.nightValue, { n: usage.nightMinutes }) });
  if (usage.opens !== undefined && usage.opens > 0) chips.push({ key: 'opens', icon: 'phone', label: c.opens, value: fill(c.opensValue, { opens: usage.opens, m: usage.longestSessionMin ?? 0 }) });
  const [tip] = tips({ history: app.history, today: app.today, settings: app.settings, healToday: app.healToday }, 'day');
  const streak = streaks(app.history, app.today)?.current ?? 0;

  return (
    <View style={{ gap: 12 }}>
      <Button label={copy.share.homeButton} variant="ghost" size="compact" onPress={() => router.push('/share-day')} />
      <Text style={type.body}>{fill(copy.stats.todayMinutes, { used: usage.totalMinutes })}</Text>
      <AppUsageCard View={AppUsageView} byApp={usage.minutesByApp} />
      <HpReceipt lines={lines} hp={r.hp} />
      {chips.length > 0 && <ChipRows chips={chips} large={large} />}
      {tip && <TipCard title={copy.stats.tipTitle} lines={[tipText(tip, streak)]} />}
    </View>
  );
}
