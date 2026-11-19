import {
  answerLimitReview, baselineDay, evaluateLimitReview, isInBaseline, nextTaperPreview, overrideLimit, resolveLimit, roundTo5, taperStep,
} from '@/src/core/limit/limit';
import { defaultSettings } from '@/src/core/history/repo';
import { addDays } from '@/src/core/dates';
import type { HistoryMap, Settings } from '@/src/core/types';

const onboarded = (over: Partial<Settings> = {}): Settings => ({
  ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes: 60, limitSetOn: '2026-10-01', ...over,
});
const baselineHistory = (minutes: number): HistoryMap =>
  Object.fromEntries(Array.from({ length: 7 }, (_, i) => {
    const d = addDays('2026-10-01', i);
    return [d, { usage: { date: d, totalMinutes: minutes, nightMinutes: 0 }, taps: { back: 0, extra: 0 }, limitMinutes: null, hp: 0 }];
  }));

describe('roundTo5', () => {
  test.each([[52, 50], [53, 55], [52.5, 55], [2, 5], [0, 5]])('%d → %d', (x, y) => expect(roundTo5(x)).toBe(y));
});

describe('taperStep', () => {
  test.each([[60, 50], [50, 45], [35, 30], [30, 30], [25, 25]])('%d → %d', (a, b) => expect(taperStep(a)).toBe(b));
});

describe('baseline', () => {
  test('in baseline before baselineEndsOn', () => {
    expect(isInBaseline(onboarded(), '2026-10-07')).toBe(true);
    expect(isInBaseline(onboarded(), '2026-10-08')).toBe(false);
  });
  test('baselineDay counts from 1', () => {
    expect(baselineDay(onboarded(), '2026-10-01')).toBe(1);
    expect(baselineDay(onboarded(), '2026-10-07')).toBe(7);
  });
});

describe('measuring-week review', () => {
  const today = '2026-10-08';
  test('waits for day 8, a chosen limit, and an unfinished review', () => {
    const history = baselineHistory(60);
    expect(evaluateLimitReview(onboarded(), history, '2026-10-07')).toBeNull();
    expect(evaluateLimitReview(onboarded({ limitMinutes: null }), history, today)).toBeNull();
    expect(evaluateLimitReview(onboarded({ limitReviewDone: true }), history, today)).toBeNull();
    expect(evaluateLimitReview(defaultSettings(), history, today)).toBeNull();
  });
  test('averages only measured dates, includes measured zeros and excludes today and earlier dates', () => {
    const record = (date: string, totalMinutes: number) => ({
      ...baselineHistory(60)['2026-10-01']!,
      usage: { date, totalMinutes, nightMinutes: 0 },
    });
    const history = Object.fromEntries([
      record('2026-09-30', 200), record('2026-10-01', 0), record('2026-10-04', 75),
      record('2026-10-07', 60), record('2026-10-08', 200),
    ].map(r => [r.usage.date, r]));
    expect(evaluateLimitReview(onboarded(), history, today)).toEqual({ suggested: 40 });
    expect(evaluateLimitReview(onboarded(), history, '2026-10-25')).toEqual({ suggested: 40 });
  });
  test.each([[100, 60, 50], [42, 100, 35], [15, 100, 30], [100, 30, null], [15, 25, null]])(
    'mean %i at a limit of %i → %s', (mean, limitMinutes, suggested) => {
      expect(evaluateLimitReview(onboarded({ limitMinutes }), baselineHistory(mean), today)).toEqual({ suggested });
    },
  );
  test('no data or fewer than three measured days skips the card', () => {
    const history = Object.fromEntries(Object.entries(baselineHistory(40)).slice(0, 2));
    expect(evaluateLimitReview(onboarded(), {}, today)).toEqual({ suggested: null });
    expect(evaluateLimitReview(onboarded(), history, today)).toEqual({ suggested: null });
  });
  test('keeping the limit starts taper on the answer day', () => {
    const s = onboarded({ limitIsOverride: true });
    const history = baselineHistory(40);
    const next = answerLimitReview(s, history, '2026-10-10', false);
    expect(next).toMatchObject({ limitMinutes: 60, pendingLimit: null, limitReviewDone: true, limitSetOn: '2026-10-10', limitIsOverride: true });
    expect(resolveLimit(next, '2026-10-16')).toEqual(next);
    expect(answerLimitReview(next, history, '2026-10-11', true)).toEqual(next);
  });
  test('accepting keeps today\'s limit and schedules the suggestion for tomorrow (D-040)', () => {
    const s = onboarded({ limitIsOverride: true });
    const history = baselineHistory(40);
    const next = answerLimitReview(s, history, '2026-10-10', true);
    expect(next).toMatchObject({ limitMinutes: 60, pendingLimit: { minutes: 35, from: '2026-10-11' }, limitReviewDone: true, limitSetOn: '2026-10-11' });
    expect(resolveLimit(next, '2026-10-10')).toEqual(next);
    expect(resolveLimit(next, '2026-10-11')).toMatchObject({ limitMinutes: 35, pendingLimit: null, limitIsOverride: false, limitSetOn: '2026-10-11' });
    expect(resolveLimit(next, '2026-10-18')).toMatchObject({ limitMinutes: 30, pendingLimit: null, limitSetOn: '2026-10-18' });
    expect(answerLimitReview(next, history, '2026-10-10', false)).toEqual(next);
  });
});

describe('resolveLimit', () => {
  test('leaves the chosen limit in place during measurement and until the review finishes', () => {
    const s = onboarded();
    expect(resolveLimit(s, '2026-10-07')).toEqual(s);
    expect(resolveLimit(s, '2026-10-28')).toEqual(s);
  });
  test('applies one taper step per full week, catching up after a long gap', () => {
    const s = onboarded({ limitReviewDone: true, limitSetOn: '2026-10-08' });
    expect(resolveLimit(s, '2026-10-22')).toMatchObject({ limitMinutes: 45, limitSetOn: '2026-10-22' });
    expect(resolveLimit(s, '2026-10-14')).toEqual(s);
    expect(resolveLimit(s, '2027-10-08').limitMinutes).toBe(30);
  });
  test('does not fabricate a limit for legacy installs or taper without a valid anchor', () => {
    const legacy = onboarded({ limitMinutes: null });
    const noAnchor = onboarded({ limitReviewDone: true, limitSetOn: null });
    expect(resolveLimit(defaultSettings(), '2026-10-28')).toEqual(defaultSettings());
    expect(resolveLimit(legacy, '2026-10-28')).toEqual(legacy);
    expect(resolveLimit(noAnchor, '2026-10-28')).toEqual(noAnchor);
  });
});

describe('overrideLimit', () => {
  const s = onboarded({ limitMinutes: 60, limitSetOn: '2026-10-08' });
  test('±5 and marks override', () => {
    expect(overrideLimit(s, -5, '2026-10-10')).toMatchObject({ limitMinutes: 55, limitIsOverride: true, limitSetOn: '2026-10-10' });
  });
  test('clamps to 5–600', () => {
    expect(overrideLimit({ ...s, limitMinutes: 5 }, -5, '2026-10-10').limitMinutes).toBe(5);
    expect(overrideLimit({ ...s, limitMinutes: 600 }, 5, '2026-10-10').limitMinutes).toBe(600);
  });
  test('a manual change while a suggestion waits starts from it and applies now', () => {
    const pending = { ...s, pendingLimit: { minutes: 35, from: '2026-10-11' } };
    expect(overrideLimit(pending, 5, '2026-10-10')).toMatchObject({ limitMinutes: 40, pendingLimit: null, limitIsOverride: true, limitSetOn: '2026-10-10' });
  });
  test('no-op when no limit has been picked', () => {
    const b = onboarded({ limitMinutes: null });
    expect(overrideLimit(b, 5, '2026-10-03')).toEqual(b);
  });
});

test('nextTaperPreview', () => {
  expect(nextTaperPreview(60)).toBe(50);
  expect(nextTaperPreview(null)).toBeNull();
});
