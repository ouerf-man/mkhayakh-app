import { useState } from 'react';
import { useWindowDimensions, Pressable, Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { fill } from '@/src/core/copy/copy';
import { addDays, fromDateKey, monthOf } from '@/src/core/dates';
import { moodFor } from '@/src/core/score/score';
import { buildMonthCells } from '@/src/core/trend/calendar';
import { bestDay, monthAverage, overall } from '@/src/core/trend/trend';
import { createAppUsageView } from '@/src/platform';
import { useApp } from '@/src/state/AppProvider';
import { Calendar } from '@/src/ui/components/Calendar';
import { HpSticker, MoodChip } from '@/src/ui/components/HpBadge';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { StickerChip } from '@/src/ui/components/StickerChip';
import { TrendLine } from '@/src/ui/components/TrendLine';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { AllView } from '@/src/ui/stats/AllView';
import { DayView } from '@/src/ui/stats/DayView';
import { isolateHp } from '@/src/ui/stats/hpText';
import { colors, radius, type } from '@/src/ui/theme';

type Tab = 'day' | 'month' | 'all';

const AppUsageView = createAppUsageView();

export default function Stats() {
  const app = useApp();
  const { fontScale, width } = useWindowDimensions();
  const large = fontScale > 1.3 || width < 360;
  const [tab, setTab] = useState<Tab>('day');
  const month = monthOf(app.today);
  const monthName = copy.months[fromDateKey(app.today).getMonth()]!;
  const avg = monthAverage(app.history, month);
  const best = bestDay(app.history, month);
  const all = overall(app.history);
  const previousDay = addDays(`${month}-01`, -1);
  const previous = monthAverage(app.history, monthOf(previousDay));
  const delta = avg === null || previous === null ? 0 : avg - previous;
  const metric = tab === 'month' ? avg : tab === 'day' ? app.todayRecord?.hp ?? null : all.averageHp;
  const mood = moodFor(metric ?? 100);
  const heading = tab === 'month' ? fill(copy.stats.monthAverage, { month: monthName })
    : tab === 'day' ? copy.stats.tabs.day : copy.stats.sinceStart;

  return (
    <Screen paddingBottom={12}>
      <View style={{ paddingHorizontal: 16, paddingTop: 6, gap: 12 }}>
        <ScreenHeading style={[type.display, { paddingHorizontal: 4 }]}>{copy.stats.title}</ScreenHeading>
        <View style={{ flexDirection: large ? 'column' : 'row', gap: 4, backgroundColor: colors.border, borderRadius: radius.sm, padding: 3 }}>
          {(['day', 'month', 'all'] as const).map((key) => (
            <Pressable key={key} accessibilityRole="tab" accessibilityLabel={copy.stats.tabs[key]} accessibilityState={{ selected: tab === key }}
              onPress={() => setTab(key)} style={{ flexGrow: 1, flexBasis: large ? 'auto' : 0, minHeight: 44, padding: 4, borderRadius: 8,
                alignItems: 'center', justifyContent: 'center', backgroundColor: tab === key ? colors.card : colors.border }}>
              <Text style={[type.caption, { textAlign: 'center' }]}>{copy.stats.tabs[key]}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ gap: 2, paddingHorizontal: 4 }}>
          <Text style={[type.caption, { color: colors.ink2, textAlign: 'center' }]}>{heading}</Text>
          {metric === null ? <Text style={[type.body, { textAlign: 'center' }]}>{copy.stats.noData}</Text> : (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
              <Mascot mood={mood} size={76} accessibilityLabel={copy.appName} />
              <HpSticker hp={metric} compact />
              <MoodChip mood={mood} />
            </View>
          )}
          {tab === 'month' && delta !== 0 && (
            <TrendLine up={delta > 0} text={fill(delta > 0 ? copy.stats.monthUp : copy.stats.monthDown, {
              month: copy.months[fromDateKey(previousDay).getMonth()]!, diff: Math.abs(delta),
            })} />
          )}
        </View>
        {tab === 'day' && <DayView AppUsageView={AppUsageView} large={large} />}
        {tab === 'month' && (
          <>
            <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: 9 }}>
              <Calendar cells={buildMonthCells(month, app.history, app.today)} />
            </View>
            <View style={{ flexDirection: large ? 'column' : 'row', gap: 8 }}>
              <StickerChip icon="medal" label={copy.stats.bestDay}
                value={best ? isolateHp(fill(copy.stats.dayAndHp, { day: fromDateKey(best.date).getDate(), month: monthName, hp: best.hp })) : copy.stats.noData} />
              <StickerChip icon="mechmoum" label={copy.stats.sinceStart}
                value={isolateHp(fill(copy.stats.daysAndHp, { days: all.days, hp: all.averageHp ?? 0 }))} />
            </View>
          </>
        )}
        {tab === 'all' && <AllView large={large} />}
      </View>
    </Screen>
  );
}
