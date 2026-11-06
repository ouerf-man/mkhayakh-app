import { addDays, daysBetween } from './dates';
import { countIn, validUsage } from './history/validation';
import type { HistoryRepo } from './history/repo';
import { isInBaseline, resolveLimit } from './limit/limit';
import { computeHp } from './score/score';
import type { DateKey, HistoryMap, Settings, UsageSource } from './types';

export function completeOnboarding(s: Settings, today: DateKey): Settings {
  return { ...s, onboardedAt: today, baselineEndsOn: addDays(today, 7) };
}

/** Builds records from the last recorded day (recomputed, it may have changed) through today. */
export async function syncHistory(o: {
  source: UsageSource; repo: HistoryRepo; settings: Settings; today: DateKey; isCurrent?: () => boolean;
}): Promise<{ settings: Settings; history: HistoryMap }> {
  const { source, repo, today } = o;
  const checkCurrent = () => { if (o.isCurrent && !o.isCurrent()) throw new Error('Superseded sync'); };
  checkCurrent();
  let settings = o.settings;
  const history = Object.fromEntries(Object.entries(repo.getAll()).filter(([date]) => daysBetween(date, today) >= 0));
  if (!settings.onboardedAt) return { settings, history };

  const recorded = Object.keys(history).sort();
  const start = recorded.length ? recorded[recorded.length - 1]! : settings.onboardedAt;

  for (let d = start; daysBetween(d, today) >= 0; d = addDays(d, 1)) {
    settings = resolveLimit(settings, history, d);
    const usage = await source.getUsage(d);
    checkCurrent();
    const taps = await source.getShieldTaps(d);
    checkCurrent();
    if (!validUsage(usage, d) || !countIn(taps.back, 0, Number.MAX_SAFE_INTEGER) || !countIn(taps.extra, 0, Number.MAX_SAFE_INTEGER)) throw new Error('Invalid usage or shield counters');
    const limitMinutes = isInBaseline(settings, d) ? null : settings.limitMinutes;
    const heal = repo.getHeal(d);
    const record = { usage, taps, heal, limitMinutes, hp: computeHp(usage, taps, limitMinutes, heal) };
    history[d] = record;
    repo.put(record);
  }
  checkCurrent();
  repo.saveSettings(settings);
  return { settings, history };
}
