import { act, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text } from 'react-native';
import { AppProvider, useApp } from '@/src/state/AppProvider';
import { addDays } from '@/src/core/dates';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { createMemoryStore } from '@/src/core/history/store';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';

let api: ReturnType<typeof useApp>;
function Probe() {
  const current = useApp();
  useEffect(() => { api = current; }, [current]);
  return <Text testID="hp">{current.todayRecord ? String(current.todayRecord.hp) : 'none'}</Text>;
}

const now = () => new Date(2026, 9, 28, 10, 0);

test('not onboarded → ready with no record', async () => {
  await render(<AppProvider source={new MockUsageSource()} store={createMemoryStore()} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  expect(api.onboarded).toBe(false);
  expect(screen.getByTestId('hp').props.children).toBe('none');
});

test('finishOnboarding syncs today and applies a plan', async () => {
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 40, nightMinutes: 0 });
  await render(<AppProvider source={source} store={createMemoryStore()} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  await act(() => api.finishOnboarding(60));
  expect(api.onboarded).toBe(true);
  expect(api.todayRecord?.hp).toBe(100);
  expect(api.mood).toBe('happy');
  expect(source.lastPlan?.limitMinutes).toBe(60);
});

test('lost authorization is flagged and nothing is synced', async () => {
  const source = new MockUsageSource();
  const store = createMemoryStore();
  await render(<AppProvider source={source} store={store} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  await act(() => api.finishOnboarding(60));
  source.setAuth('denied');
  await act(() => api.refresh());
  expect(api.accessLost).toBe(true);
});

test('an onboarded dev session resumes after the mock authorization restarts', async () => {
  const store = createMemoryStore();
  const first = await render(<AppProvider source={new MockUsageSource()} store={store} now={now}><Probe /></AppProvider>);
  await act(() => api.finishOnboarding(60));
  await first.unmount();
  const source = new MockUsageSource({ auth: 'notDetermined' });
  source.setUsage({ date: '2026-10-28', totalMinutes: 40, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  expect(api.accessLost).toBe(false);
  expect(api.todayRecord?.hp).toBe(100);
});

test('heal grants capped points, persists, and raises HP', async () => {
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 80, nightMinutes: 0 }); // 80 HP
  await render(<AppProvider source={source} store={createMemoryStore()} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  await act(() => api.finishOnboarding(60));
  let gained = 0;
  await act(async () => { gained = await api.heal('game'); });
  expect(gained).toBe(5);
  expect(api.healToday).toEqual({ games: 1, breaks: 0 });
  expect(api.todayRecord?.hp).toBe(85);
  for (let i = 0; i < 3; i++) await act(async () => { await api.heal('game'); });
  expect(api.healToday.games).toBe(3);
});

test('saveBest reports new records and exposes best scores', async () => {
  await render(<AppProvider source={new MockUsageSource()} store={createMemoryStore()} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  let isNew = false;
  await act(() => { isNew = api.saveBest('odd', 9); });
  expect(isNew).toBe(true);
  await waitFor(() => expect(api.best.odd).toBe(9));
  await act(() => { isNew = api.saveBest('odd', 4); });
  expect(isNew).toBe(false);
});

test('saveHood records a solve and exposes hood progress (D-048)', async () => {
  const store = createMemoryStore();
  await render(<AppProvider source={new MockUsageSource()} store={store} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  expect(api.hood.solved).toBe(0);
  await act(() => { api.saveHood({ kind: 'daily', number: 1, size: 6, grade: 'medium', seed: 1 }, { seconds: 50, stars: 3, hints: 0 }); });
  await waitFor(() => expect(api.hood.solved).toBe(1));
  expect(api.hood.day.daily).toEqual({ seconds: 50, stars: 3, hints: 0 });
  expect(new HistoryRepo(store).getHood('2026-10-28').solved).toBe(1);
});

test.each(['authorizationStatus', 'getUsage', 'applyPlan'] as const)('recovers from a rejected %s without hanging or an unhandled rejection', async method => {
  const source = new MockUsageSource();
  await render(<AppProvider source={source} store={createMemoryStore()} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  const failure = jest.spyOn(source, method).mockRejectedValueOnce(new Error('unavailable'));
  await act(async () => { await expect(api.finishOnboarding(60)).resolves.toBe(true); });
  expect(api.status).toBe('ready');
  expect(api.syncError).toBe(true);
  failure.mockRestore();
  await act(() => api.refresh());
  expect(api.syncError).toBe(false);
  expect(api.todayRecord).not.toBeNull();
});

test('revocation over midnight clears yesterday from today’s record', async () => {
  let clock = new Date(2026, 9, 28, 23);
  const source = new MockUsageSource();
  await render(<AppProvider source={source} store={createMemoryStore()} now={() => clock}><Probe /></AppProvider>);
  await act(() => api.finishOnboarding(60));
  expect(api.todayRecord?.usage.date).toBe('2026-10-28');
  clock = new Date(2026, 9, 29, 1); source.setAuth('denied');
  await act(() => api.refresh());
  expect(api.today).toBe('2026-10-29');
  expect(api.todayRecord).toBeNull();
  expect(api.accessLost).toBe(true);
});
test('saveTea stores tea progress apart from hood (D-067)', async () => {
  const store = createMemoryStore();
  await render(<AppProvider source={new MockUsageSource()} store={store} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  expect(api.tea.solved).toBe(0);
  await act(() => { api.saveTea({ kind: 'starter', number: 0, size: 4, grade: 'easy', seed: 1, lesson: 1 }, { seconds: 20, stars: 3, hints: 0 }); });
  await waitFor(() => expect(api.tea.solved).toBe(1));
  expect(api.hood.solved).toBe(0);
  expect(new HistoryRepo(store).getTea('2026-10-28').solved).toBe(1);
});

test('missing app selection requires repicking and does not manufacture zero use', async () => {
  const source = new MockUsageSource();
  await render(<AppProvider source={source} store={createMemoryStore()} now={now}><Probe /></AppProvider>);
  await act(() => api.finishOnboarding(60));
  jest.spyOn(source, 'hasPickedApps').mockResolvedValue(false);
  const usage = jest.spyOn(source, 'getUsage'); usage.mockClear();
  await act(() => api.refresh());
  expect(api.needsApps).toBe(true);
  expect(usage).not.toHaveBeenCalled();
});

test('an older refresh cannot overwrite a later revocation or apply its plan', async () => {
  const source = new MockUsageSource(); const store = createMemoryStore();
  await render(<AppProvider source={source} store={store} now={now}><Probe /></AppProvider>);
  await act(() => api.finishOnboarding(60));
  const old = await source.getUsage('2026-10-28');
  let release!: (value: typeof old) => void;
  jest.spyOn(source, 'getUsage').mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
  const apply = jest.spyOn(source, 'applyPlan'); apply.mockClear();
  let pending!: Promise<void>;
  await act(async () => { pending = api.refresh(); });
  source.setAuth('denied'); await act(() => api.refresh());
  await act(async () => { release(old); await pending; });
  expect(api.accessLost).toBe(true);
  expect(apply).not.toHaveBeenCalled();
});

test('storage read failures leave a ready error state and retry restores the saved session', async () => {
  const store = createMemoryStore();
  const first = await render(<AppProvider source={new MockUsageSource()} store={store} now={now}><Probe /></AppProvider>);
  await act(() => api.finishOnboarding(60)); await first.unmount();
  const read = jest.spyOn(store, 'getString').mockImplementation(() => { throw new Error('disk unavailable'); });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  expect(api.syncError).toBe(true);
  read.mockRestore(); await act(() => api.refresh());
  expect(api.onboarded).toBe(true); expect(api.syncError).toBe(false);
});

test('failed local writes do not grant healing or claim a new record', async () => {
  const store = createMemoryStore();
  await render(<AppProvider source={new MockUsageSource()} store={store} now={now}><Probe /></AppProvider>);
  await act(() => api.finishOnboarding(60));
  jest.spyOn(store, 'set').mockImplementation(() => { throw new Error('disk full'); });
  let points = -1; let best = true;
  await act(async () => { points = await api.heal('game'); best = api.saveBest('odd', 5); });
  expect(points).toBe(0); expect(best).toBe(false); expect(api.syncError).toBe(true);
});

test('a midnight refresh failure still resets the visible daily healing allowance', async () => {
  let clock = new Date(2026, 9, 28, 23);
  const source = new MockUsageSource();
  await render(<AppProvider source={source} store={createMemoryStore()} now={() => clock}><Probe /></AppProvider>);
  await act(() => api.finishOnboarding(60)); await act(() => api.heal('game'));
  expect(api.healToday.games).toBe(1);
  clock = new Date(2026, 9, 29, 1);
  jest.spyOn(source, 'getUsage').mockRejectedValueOnce(new Error('offline'));
  await act(() => api.refresh());
  expect(api.syncError).toBe(true);
  expect(api.healToday).toEqual({ games: 0, breaks: 0 });
});

test('the local day rolls over while the app stays open', async () => {
  jest.useFakeTimers();
  let clock = new Date(2026, 9, 28, 23, 59, 59);
  const app = await render(<AppProvider source={new MockUsageSource()} store={createMemoryStore()} now={() => clock}><Probe /></AppProvider>);
  await act(() => api.finishOnboarding(60));
  clock = new Date(2026, 9, 29);
  await act(async () => { jest.advanceTimersByTime(1000); });
  expect(api.today).toBe('2026-10-29');
  await app.unmount(); jest.useRealTimers();
});

test('completing the legacy picker keeps the original week and resolves the pending review only once', async () => {
  const store = createMemoryStore(); const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-21', baselineEndsOn: '2026-10-28' });
  const source = new MockUsageSource();
  for (let i = 0; i < 7; i++) {
    source.setUsage({ date: addDays('2026-10-21', i), totalMinutes: 45, nightMinutes: 0 });
  }
  await render(<AppProvider source={source} store={store} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  expect(api.settings.limitMinutes).toBeNull();
  expect(source.lastPlan).toBeNull();
  await act(() => api.finishOnboarding(90));
  expect(api.settings).toMatchObject({ onboardedAt: '2026-10-21', baselineEndsOn: '2026-10-28', limitMinutes: 90, limitReviewDone: false });
  expect(api.limitSuggestion).toBe(40);
  expect(source.lastPlan?.limitMinutes).toBe(90);
  await act(() => api.answerReview(true));
  await act(() => api.answerReview(false));
  await act(() => api.refresh());
  expect(api.limitSuggestion).toBeNull();
  expect(api.settings).toMatchObject({ limitMinutes: 90, pendingLimit: { minutes: 40, from: '2026-10-29' }, limitSetOn: '2026-10-29', limitReviewDone: true });
  expect(source.lastPlan?.limitMinutes).toBe(90);
});

test('at 100 HP heal grants nothing and uses no slot (D-061)', async () => {
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 40, nightMinutes: 0 });
  const store = createMemoryStore();
  await render(<AppProvider source={source} store={store} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  await act(() => api.finishOnboarding(60));
  expect(api.todayRecord?.hp).toBe(100);
  let gained = -1;
  await act(async () => { gained = await api.heal('break'); });
  expect(gained).toBe(0);
  expect(new HistoryRepo(store).getHeal('2026-10-28')).toEqual({ games: 0, breaks: 0 });
});

describe('reminders (D-059)', () => {
  const onboarded = async (o: { minutes?: number; hooks?: Parameters<typeof AppProvider>[0]['hooks']; clock?: () => Date } = {}) => {
    const source = new MockUsageSource();
    source.setUsage({ date: '2026-10-28', totalMinutes: o.minutes ?? 30, nightMinutes: 0 });
    const store = createMemoryStore();
    const app = await render(<AppProvider source={source} store={store} now={o.clock ?? now} hooks={o.hooks}><Probe /></AppProvider>);
    await waitFor(() => expect(api.status).toBe('ready'));
    await act(() => api.finishOnboarding(60));
    return { source, store, app };
  };

  test('the reminders switch (nudgesOn) also turns off the low-HP puzzle alert', async () => {
    const { source } = await onboarded();
    expect(source.lastPlan?.lowHpMinutes).not.toBeNull();
    await act(() => api.updateSettings({ nudgesOn: false }));
    expect(source.lastPlan?.lowHpMinutes).toBeNull();
  });

  test('one puzzle alert a day: after its minute passed, a heal does not place a later one', async () => {
    const { source } = await onboarded();
    const first = source.lastPlan!.lowHpMinutes!;
    expect(first).toBeGreaterThan(30);
    source.setUsage({ date: '2026-10-28', totalMinutes: first + 5, nightMinutes: 0 });
    await act(() => api.refresh());
    await act(async () => { await api.heal('game'); });
    expect(api.todayRecord!.hp).toBeGreaterThanOrEqual(40);
    expect(source.lastPlan?.lowHpMinutes).toBeNull();
  });

  test('a puzzle alert still ahead today can move', async () => {
    const { source } = await onboarded();
    const first = source.lastPlan!.lowHpMinutes!;
    await act(async () => { await api.heal('game'); }); // HP was 100: nothing granted, same minute
    source.setUsage({ date: '2026-10-28', totalMinutes: 80, nightMinutes: 0 });
    await act(() => api.refresh());
    expect(source.lastPlan?.lowHpMinutes).not.toBeNull();
    expect(source.lastPlan!.lowHpMinutes).toBeLessThanOrEqual(first);
  });

  test('turned off while access is lost, apps are missing or sync fails: pending reminders are cancelled', async () => {
    const scheduleNudges = jest.fn(async () => {});
    const hooks = { scheduleNudges };
    const { source } = await onboarded({ hooks });
    await act(() => api.updateSettings({ nudgesOn: false }));
    scheduleNudges.mockClear();
    source.setAuth('denied');
    await act(() => api.refresh());
    expect(scheduleNudges).toHaveBeenCalledWith([]);
    source.setAuth('granted');
    scheduleNudges.mockClear();
    const picked = jest.spyOn(source, 'hasPickedApps').mockResolvedValueOnce(false);
    await act(() => api.refresh());
    expect(scheduleNudges).toHaveBeenCalledWith([]);
    picked.mockRestore();
    scheduleNudges.mockClear();
    jest.spyOn(source, 'getUsage').mockRejectedValueOnce(new Error('offline'));
    await act(() => api.refresh());
    expect(api.syncError).toBe(true);
    expect(scheduleNudges).toHaveBeenCalledWith([]);
  });

  test('access lost with reminders on: nothing new is scheduled', async () => {
    const scheduleNudges = jest.fn(async () => {});
    const hooks = { scheduleNudges };
    const { source } = await onboarded({ hooks });
    scheduleNudges.mockClear();
    source.setAuth('denied');
    await act(() => api.refresh());
    expect(scheduleNudges).not.toHaveBeenCalled();
  });

  test('Home re-renders at 21:00 for the evening card', async () => {
    jest.useFakeTimers();
    let clock = new Date(2026, 9, 28, 20, 59, 59);
    const { app } = await onboarded({ clock: () => clock });
    const before = api;
    clock = new Date(2026, 9, 28, 21, 0, 0);
    await act(async () => { jest.advanceTimersByTime(1000); });
    expect(api).not.toBe(before);
    expect(api.now().getHours()).toBe(21);
    await app.unmount(); jest.useRealTimers();
  });
});
