import { addDays, daysBetween } from './dates';
import { countIn, validUsage } from './history/validation';
import type { HistoryRepo } from './history/repo';
import { clampLimit, evaluateLimitReview, resolveLimit } from './limit/limit';
import { computeHp } from './score/score';
import type { DateKey, DayRecord, HistoryMap, Settings, UsageSource } from './types';

export function completeOnboarding(s: Settings, today: DateKey, minutes: number): Settings {
  if (s.limitMinutes !== null) return s;
  const onboardedAt = s.onboardedAt ?? today;
  return { ...s, onboardedAt, baselineEndsOn: s.baselineEndsOn ?? addDays(onboardedAt, 7),
    limitMinutes: clampLimit(minutes), limitSetOn: today, limitIsOverride: false, limitReviewDone: false };
}

/** Builds records from the last recorded day (recomputed, it may have changed) through today. */
export async function syncHistory(o: {
  source: UsageSource; repo: HistoryRepo; settings: Settings; today: DateKey; isCurrent?: () => boolean;
}): Promise<{ settings: Settings; history: HistoryMap; limitSuggestion: number | null }> {
  const { source, repo, today } = o;
  const checkCurrent = () => { if (o.isCurrent && !o.isCurrent()) throw new Error('Superseded sync'); };
  checkCurrent();
  let settings = o.settings;
  let limitSuggestion: number | null = null;
  const history = Object.fromEntries(Object.entries(repo.getAll()).filter(([date]) => daysBetween(date, today) >= 0));
  if (!settings.onboardedAt) return { settings, history, limitSuggestion };

  const recorded = Object.keys(history).sort();
  const start = recorded.length ? recorded[recorded.length - 1]! : settings.onboardedAt;
  const updated: DayRecord[] = [];

  for (let d = start; daysBetween(d, today) >= 0; d = addDays(d, 1)) {
    const previous = history[d];
    const beforeMigrationPick = !settings.limitReviewDone && !settings.limitIsOverride && settings.limitSetOn !== null && d < settings.limitSetOn;
    if (limitSuggestion === null) {
      const review = evaluateLimitReview(settings, history, d);
      if (review?.suggested === null) {
        settings = { ...settings, limitReviewDone: true, limitSetOn: settings.baselineEndsOn };
      } else if (review) {
        limitSuggestion = review.suggested;
      }
    }
    settings = resolveLimit(settings, d);
    const usage = await source.getUsage(d);
    checkCurrent();
    if (usage === null) continue;
    const taps = await source.getShieldTaps(d);
    checkCurrent();
    if (!validUsage(usage, d) || !countIn(taps.back, 0, Number.MAX_SAFE_INTEGER) || !countIn(taps.extra, 0, Number.MAX_SAFE_INTEGER)) throw new Error('Invalid usage or shield counters');
    const limitMinutes = d !== today && (previous || beforeMigrationPick) ? previous?.limitMinutes ?? null : settings.limitMinutes;
    const heal = repo.getHeal(d);
    const record = { usage, taps, heal, limitMinutes, hp: computeHp(usage, taps, limitMinutes, heal, settings.extraTapsPerDay) };
    history[d] = record;
    updated.push(record);
  }
  checkCurrent();
  for (const record of updated) repo.put(record);
  repo.saveSettings(settings);
  return { settings, history, limitSuggestion };
}
