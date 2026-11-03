import { addDays, daysBetween } from './dates';
import type { HistoryRepo } from './history/repo';
import { isInBaseline, resolveLimit } from './limit/limit';
import { computeHp } from './score/score';
import type { DateKey, HistoryMap, Settings, UsageSource } from './types';

export function completeOnboarding(s: Settings, today: DateKey): Settings {
  return { ...s, onboardedAt: today, baselineEndsOn: addDays(today, 7) };
}

/** Builds records from the last recorded day (recomputed, it may have changed) through today. */
export async function syncHistory(o: {
  source: UsageSource; repo: HistoryRepo; settings: Settings; today: DateKey;
}): Promise<{ settings: Settings; history: HistoryMap }> {
  const { source, repo, today } = o;
  let settings = o.settings;
  const history = repo.getAll();
  if (!settings.onboardedAt) return { settings, history };

  const recorded = Object.keys(history).sort();
  const start = recorded.length ? recorded[recorded.length - 1]! : settings.onboardedAt;

  for (let d = start; daysBetween(d, today) >= 0; d = addDays(d, 1)) {
    settings = resolveLimit(settings, history, d);
    const usage = await source.getUsage(d);
    const taps = await source.getShieldTaps(d);
    const limitMinutes = isInBaseline(settings, d) ? null : settings.limitMinutes;
    const heal = repo.getHeal(d);
    const record = { usage, taps, heal, limitMinutes, hp: computeHp(usage, taps, limitMinutes, heal) };
    history[d] = record;
    repo.put(record);
  }
  repo.saveSettings(settings);
  return { settings, history };
}
