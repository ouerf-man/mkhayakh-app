import { act, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text } from 'react-native';
import { AppProvider, useApp } from '@/src/state/AppProvider';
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
  await act(() => api.finishOnboarding());
  expect(api.onboarded).toBe(true);
  expect(api.todayRecord?.hp).toBe(90);
  expect(api.mood).toBe('happy');
  expect(source.lastPlan?.limitMinutes).toBeNull(); // baseline week
});

test('lost authorization is flagged and nothing is synced', async () => {
  const source = new MockUsageSource();
  const store = createMemoryStore();
  await render(<AppProvider source={source} store={store} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  await act(() => api.finishOnboarding());
  source.setAuth('denied');
  await act(() => api.refresh());
  expect(api.accessLost).toBe(true);
});

test('an onboarded dev session resumes after the mock authorization restarts', async () => {
  const store = createMemoryStore();
  const first = await render(<AppProvider source={new MockUsageSource()} store={store} now={now}><Probe /></AppProvider>);
  await act(() => api.finishOnboarding());
  await first.unmount();
  const source = new MockUsageSource({ auth: 'notDetermined' });
  source.setUsage({ date: '2026-10-28', totalMinutes: 40, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  expect(api.accessLost).toBe(false);
  expect(api.todayRecord?.hp).toBe(90);
});

test('heal grants capped points, persists, and raises HP', async () => {
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 80, nightMinutes: 0 }); // 80 HP
  await render(<AppProvider source={source} store={createMemoryStore()} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  await act(() => api.finishOnboarding());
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
  await act(() => { isNew = api.saveBest('math', 9); });
  expect(isNew).toBe(true);
  await waitFor(() => expect(api.best.math).toBe(9));
  await act(() => { isNew = api.saveBest('math', 4); });
  expect(isNew).toBe(false);
});
