import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { buildInterventionPlan } from '../core/copy/plan';
import { toDateKey } from '../core/dates';
import { HistoryRepo } from '../core/history/repo';
import type { KeyValueStore } from '../core/history/store';
import { GAME_IDS } from '../core/games/rules';
import { grantHeal } from '../core/heal/heal';
import { overrideLimit } from '../core/limit/limit';
import { moodFor } from '../core/score/score';
import { completeOnboarding, syncHistory } from '../core/sync';
import { trend as computeTrend } from '../core/trend/trend';
import type { DateKey, DayRecord, GameId, HealLog, HistoryMap, Mood, Settings, TrendResult, UsageSource } from '../core/types';

interface AppStateShape {
  healToday: HealLog;
  best: Record<GameId, number | null>;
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
  heal(kind: 'game' | 'break'): Promise<number>;
  saveBest(game: GameId, score: number): boolean;
  refresh(): Promise<void>;
  finishOnboarding(): Promise<void>;
  changeLimit(delta: number): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  source: UsageSource;
}

const readBest = (repo: HistoryRepo): Record<GameId, number | null> =>
  Object.fromEntries(GAME_IDS.map((g) => [g, repo.getBest(g)])) as Record<GameId, number | null>;

const Ctx = createContext<(AppStateShape & AppActions) | null>(null);

export function AppProvider({ source, store, now = () => new Date(), children }: {
  source: UsageSource; store: KeyValueStore; now?: () => Date; children: ReactNode;
}) {
  const repo = useMemo(() => new HistoryRepo(store), [store]);
  const [state, setState] = useState<AppStateShape>(() => {
    const settings = repo.getSettings();
    return {
      healToday: repo.getHeal(toDateKey(now())), best: readBest(repo),
      status: 'loading', onboarded: settings.onboardedAt !== null, accessLost: false, today: toDateKey(now()),
      settings, history: {}, todayRecord: null, mood: 'happy', trend: { direction: 'none', diff: 0 },
    };
  });
  const nowRef = useRef(now);

  const refresh = useCallback(async () => {
    const today = toDateKey(nowRef.current());
    const stored = repo.getSettings();
    if (!stored.onboardedAt) {
      setState((s) => ({ ...s, status: 'ready', onboarded: false, today, settings: stored, healToday: repo.getHeal(today), best: readBest(repo) }));
      return;
    }
    let authorization = await source.authorizationStatus();
    if (authorization === 'notDetermined') authorization = await source.requestAuthorization();
    if (authorization !== 'granted') {
      const history = repo.getAll();
      setState((s) => ({ ...s, status: 'ready', onboarded: true, accessLost: true, today, settings: stored, history, healToday: repo.getHeal(today), best: readBest(repo) }));
      return;
    }
    const { settings, history } = await syncHistory({ source, repo, settings: stored, today });
    const todayRecord = history[today] ?? null;
    const tr = computeTrend(history, today);
    await source.applyPlan(buildInterventionPlan({ settings, trend: tr, today }));
    setState({
      healToday: repo.getHeal(today), best: readBest(repo),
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

  const heal = useCallback(async (kind: 'game' | 'break') => {
    const today = toDateKey(nowRef.current());
    const { log, points } = grantHeal(repo.getHeal(today), kind);
    if (points > 0) repo.putHeal(today, log);
    await refresh();
    return points;
  }, [repo, refresh]);

  const saveBest = useCallback((game: GameId, score: number) => {
    const isNew = repo.putBest(game, score);
    if (isNew) setState((s) => ({ ...s, best: { ...s.best, [game]: score } }));
    return isNew;
  }, [repo]);

  const value = useMemo(
    () => ({ ...state, refresh, finishOnboarding, changeLimit, updateSettings, heal, saveBest, source }),
    [state, refresh, finishOnboarding, changeLimit, updateSettings, heal, saveBest, source],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
