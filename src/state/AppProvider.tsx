import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { buildInterventionPlan } from '../core/copy/plan';
import { toDateKey } from '../core/dates';
import { HistoryRepo } from '../core/history/repo';
import type { KeyValueStore } from '../core/history/store';
import { overrideLimit } from '../core/limit/limit';
import { moodFor } from '../core/score/score';
import { completeOnboarding, syncHistory } from '../core/sync';
import { trend as computeTrend } from '../core/trend/trend';
import type { DateKey, DayRecord, HistoryMap, Mood, Settings, TrendResult, UsageSource } from '../core/types';

interface AppStateShape {
  status: 'loading' | 'ready';
  onboarded: boolean;
  accessLost: boolean;
  today: DateKey;
  settings: Settings;
  history: HistoryMap;
  todayRecord: DayRecord | null;
  mood: Mood;
  trend: TrendResult;
}
interface AppActions {
  refresh(): Promise<void>;
  finishOnboarding(): Promise<void>;
  changeLimit(delta: number): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  source: UsageSource;
}

const Ctx = createContext<(AppStateShape & AppActions) | null>(null);

export function AppProvider({ source, store, now = () => new Date(), children }: {
  source: UsageSource; store: KeyValueStore; now?: () => Date; children: ReactNode;
}) {
  const repo = useMemo(() => new HistoryRepo(store), [store]);
  const [state, setState] = useState<AppStateShape>(() => {
    const settings = repo.getSettings();
    return {
      status: 'loading', onboarded: settings.onboardedAt !== null, accessLost: false, today: toDateKey(now()),
      settings, history: {}, todayRecord: null, mood: 'happy', trend: { direction: 'none', diff: 0 },
    };
  });
  const nowRef = useRef(now);

  const refresh = useCallback(async () => {
    const today = toDateKey(nowRef.current());
    const stored = repo.getSettings();
    if (!stored.onboardedAt) {
      setState((s) => ({ ...s, status: 'ready', onboarded: false, today, settings: stored }));
      return;
    }
    let authorization = await source.authorizationStatus();
    if (authorization === 'notDetermined') authorization = await source.requestAuthorization();
    if (authorization !== 'granted') {
      const history = repo.getAll();
      setState((s) => ({ ...s, status: 'ready', onboarded: true, accessLost: true, today, settings: stored, history }));
      return;
    }
    const { settings, history } = await syncHistory({ source, repo, settings: stored, today });
    const todayRecord = history[today] ?? null;
    const tr = computeTrend(history, today);
    await source.applyPlan(buildInterventionPlan({ settings, trend: tr, today }));
    setState({
      status: 'ready', onboarded: true, accessLost: false, today, settings, history, todayRecord,
      mood: moodFor(todayRecord?.hp ?? 100), trend: tr,
    });
  }, [repo, source]);

  useEffect(() => {
    refresh();
    const sub = RNAppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);

  const finishOnboarding = useCallback(async () => {
    repo.saveSettings(completeOnboarding(repo.getSettings(), toDateKey(nowRef.current())));
    await refresh();
  }, [repo, refresh]);

  const changeLimit = useCallback(async (delta: number) => {
    repo.saveSettings(overrideLimit(repo.getSettings(), delta, toDateKey(nowRef.current())));
    await refresh();
  }, [repo, refresh]);

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    repo.saveSettings({ ...repo.getSettings(), ...patch });
    await refresh();
  }, [repo, refresh]);

  const value = useMemo(
    () => ({ ...state, refresh, finishOnboarding, changeLimit, updateSettings, source }),
    [state, refresh, finishOnboarding, changeLimit, updateSettings, source],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
