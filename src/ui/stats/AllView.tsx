import { Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { hardestWeekday, minutesWonBack, shieldOutcome, streaks, weekBars } from '../../core/insights/insights';
import { tips } from '../../core/insights/tips';
import { overall } from '../../core/trend/trend';
import { useApp } from '../../state/AppProvider';
import { TrendLine } from '../components/TrendLine';
import { colors, radius, type } from '../theme';
import { ChipRows, type Chip } from './ChipRows';
import { TipCard } from './TipCard';
import { tipText } from './tipText';
import { isolateHp } from './hpText';
import { WeekBars } from './WeekBars';

function wonBackText(won: number): string {
  const s = copy.stats;
  if (won <= 0) return s.wonBackNone;
  return won < 120 ? fill(s.wonBackMinutes, { n: won }) : fill(s.wonBackHours, { n: Math.round(won / 60) });
}

const card = { padding: 12, borderRadius: radius.lg, backgroundColor: colors.card, gap: 8 } as const;

/** The «الكل» stats view (D-052). Each block shows only once its data exists, on iOS and Android alike. */
export function AllView({ large }: { large: boolean }) {
  const app = useApp();
  const s = copy.stats;
  const all = overall(app.history);
  const streak = streaks(app.history, app.today);
  const won = minutesWonBack(app.history, app.settings, app.today);
  const bars = weekBars(app.history, app.today);
  const outcome = shieldOutcome(app.history);
  const hardest = hardestWeekday(app.history);
  const ids = tips({ history: app.history, today: app.today, settings: app.settings, healToday: app.healToday }, 'all');
  const { direction, diff } = app.trend;

  const chips: Chip[] = [];
  if (streak) chips.push({ key: 'streak', icon: 'medal', label: s.streak, value: fill(s.streakValue, { current: streak.current, best: streak.best }) });
  if (won !== null) chips.push({ key: 'won', icon: 'hourglass', label: s.wonBack, value: wonBackText(won) });
  const hardestChip: Chip[] = hardest
    ? [{ key: 'hardest', icon: 'gym', label: s.hardestDay, value: isolateHp(fill(s.hardestDayValue, { day: copy.weekdaysLong[hardest.weekday]!, hp: hardest.hp })) }] : [];

  return (
    <View style={{ gap: 12 }}>
      <Text style={type.bodyStrong}>{isolateHp(fill(s.daysAndHp, { days: all.days, hp: all.averageHp ?? 0 }))}</Text>
      {chips.length > 0 && <ChipRows chips={chips} large={large} />}
      {won !== null && <Text style={[type.micro, { color: colors.ink2, paddingHorizontal: 4 }]}>{s.wonBackNote}</Text>}
      {hardestChip.length > 0 && <ChipRows chips={hardestChip} large={large} />}
      {bars.filter((b) => b !== null).length >= 2 && (
        <View style={card}>
          <Text style={type.cardTitle}>{s.weeks.title}</Text>
          <WeekBars bars={bars} large={large} />
          {(direction === 'up' || direction === 'down') && (
            <TrendLine up={direction === 'up'} text={isolateHp(fill(direction === 'up' ? copy.home.trendUp : copy.home.trendDown, { diff: Math.abs(diff) }))} />
          )}
        </View>
      )}
      {outcome && (
        <View style={card}>
          <Text style={type.cardTitle}>{s.outcome.title}</Text>
          <Text style={type.body}>{fill(s.outcome.back, { pct: outcome.pct })}</Text>
          <Text style={[type.caption, { color: colors.ink2 }]}>{fill(s.outcome.extra, { n: outcome.extra })}</Text>
        </View>
      )}
      <TipCard title={s.tipsTitle} lines={ids.map((id) => tipText(id, streak?.current ?? 0))} />
    </View>
  );
}
