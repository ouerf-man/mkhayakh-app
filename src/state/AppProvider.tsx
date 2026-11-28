import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { buildInterventionPlan } from '../core/copy/plan';
import { addDays, toDateKey } from '../core/dates';
import { defaultSettings, HistoryRepo } from '../core/history/repo';
import type { KeyValueStore } from '../core/history/store';
import { emptyPuzzleProgress, type PuzzleProgress, type PuzzleSolve, type PuzzleSpec } from '../core/games/puzzleDaily';
import { recordTea } from '../core/games/teaDaily';
import { emptyHoodProgress, recordHood, type HoodProgress, type HoodSolve, type HoodSpec } from '../core/games/hoodDaily';
import { GAME_IDS } from '../core/games/rules';
import { copy } from '../core/copy';
import { emptyHeal, grantHeal, healState, isFullHp } from '../core/heal/heal';
import { streaks } from '../core/insights/insights';
import { lowHpMinute } from '../core/nudges/lowHp';
import { planNudges, type Nudge } from '../core/nudges/plan';
import { placePuzzleMinute } from '../core/nudges/puzzleMark';
import { answerLimitReview, overrideLimit } from '../core/limit/limit';
import { moodFor } from '../core/score/score';
import { completeOnboarding, syncHistory } from '../core/sync';
import { trend as computeTrend } from '../core/trend/trend';
import type { DateKey, DayRecord, GameId, HealLog, HistoryMap, Mood, Settings, TrendResult, UsageSource } from '../core/types';

interface AppStateShape {
  healToday: HealLog;
  best: Record<GameId, number | null>;
  hood: HoodProgress;
  tea: PuzzleProgress;
  status: 'loading' | 'ready';
  onboarded: boolean;
  accessLost: boolean;
  needsApps: boolean;
  syncError: boolean;
  today: DateKey;
  settings: Settings;
  history: HistoryMap;
  todayRecord: DayRecord | null;
  limitSuggestion: number | null;
  mood: Mood;
  trend: TrendResult;
}
interface AppActions {
  heal(kind: 'game' | 'break'): Promise<number>;
  saveBest(game: GameId, score: number): boolean;
  saveHood(spec: HoodSpec, solve: HoodSolve): HoodProgress;
  saveTea(spec: PuzzleSpec, solve: PuzzleSolve): PuzzleProgress;
  refresh(): Promise<void>;
  finishOnboarding(minutes: number): Promise<boolean>;
  answerReview(accept: boolean): Promise<void>;
  changeLimit(delta: number): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  source: UsageSource;
  /** The provider's clock, so screens and tests agree on the hour. */
  now(): Date;
}

const readBest = (repo: HistoryRepo): Record<GameId, number | null> =>
  Object.fromEntries(GAME_IDS.map((g) => [g, repo.getBest(g)])) as Record<GameId, number | null>;

const Ctx = createContext<(AppStateShape & AppActions) | null>(null);

/** Platform hooks run after each refresh (D-059 reminders, D-060 widget and mood icon). All optional. */
export interface AppHooks {
  scheduleNudges?(list: readonly Nudge[]): Promise<void>;
  afterRefresh?(o: { today: DateKey; settings: Settings; history: HistoryMap; heal: HealLog }): Promise<void>;
}

export function AppProvider({ source, store, now = () => new Date(), hooks, children }: {
  source: UsageSource; store: KeyValueStore; now?: () => Date; hooks?: AppHooks; children: ReactNode;
}) {
  const repo = useMemo(() => new HistoryRepo(store), [store]);
  const [state, setState] = useState<AppStateShape>(() => {
    let settings = defaultSettings(); let healToday = emptyHeal();
    let best = Object.fromEntries(GAME_IDS.map(g => [g, null])) as Record<GameId, number | null>;
    let hood = emptyHoodProgress(toDateKey(now()));
    let tea = emptyPuzzleProgress(toDateKey(now()));
    let syncError = false;
    try { settings = repo.getSettings(); healToday = repo.getHeal(toDateKey(now())); best = readBest(repo); hood = repo.getHood(toDateKey(now())); tea = repo.getTea(toDateKey(now())); } catch { syncError = true; }
    return {
      healToday, best, hood, tea, syncError, needsApps: false,
      status: 'loading', onboarded: settings.onboardedAt !== null, accessLost: false, today: toDateKey(now()),
      settings, history: {}, todayRecord: null, limitSuggestion: null, mood: 'happy', trend: { direction: 'none', diff: 0 },
    };
  });
  const nowRef = useRef(now);
  useEffect(() => { nowRef.current = now; }, [now]);
  const refreshId = useRef(0);
  const reportFailure = useCallback(() => setState(s => ({ ...s, status: 'ready', syncError: true })), []);
  // Paths that skip the normal reschedule still honour «تذكير مخيّخ» off: cancel what is pending, never add new ones.
  const cancelNudgesIfOff = useCallback((s: Settings | undefined) => {
    if (!s || (s.notificationsOn && s.nudgesOn)) return;
    try { hooks?.scheduleNudges?.([])?.catch(() => {}); } catch { /* best effort */ }
  }, [hooks]);

  const refresh = useCallback(async () => {
    const id = ++refreshId.current;
    const isCurrent = () => id === refreshId.current;
    const today = toDateKey(nowRef.current());
    let stored: Settings | undefined;
    let healToday: HealLog | undefined;
    try {
      stored = repo.getSettings();
      healToday = repo.getHeal(today); const best = readBest(repo); const hood = repo.getHood(today); const tea = repo.getTea(today);
      if (!stored.onboardedAt) {
        if (isCurrent()) setState(s => ({ ...s, status: 'ready', onboarded: false, accessLost: false, needsApps: false, syncError: false,
          today, settings: stored!, history: {}, todayRecord: null, limitSuggestion: null, mood: 'happy', trend: { direction: 'none', diff: 0 }, healToday: healToday!, best, hood, tea }));
        return;
      }
      let authorization = await source.authorizationStatus();
      if (!isCurrent()) return;
      if (authorization === 'notDetermined') authorization = await source.requestAuthorization();
      if (!isCurrent()) return;
      const picked = authorization === 'granted' ? await source.hasPickedApps() : false;
      if (!isCurrent()) return;
      if (authorization !== 'granted' || !picked) {
        const history = repo.getAll(); const todayRecord = history[today] ?? null;
        setState(s => ({ ...s, status: 'ready', onboarded: true, accessLost: authorization !== 'granted', needsApps: authorization === 'granted' && !picked,
          syncError: false, today, settings: stored!, history, todayRecord, limitSuggestion: null, mood: moodFor(todayRecord?.hp ?? 100), trend: computeTrend(history, today),
          healToday: healToday!, best, hood, tea }));
        cancelNudgesIfOff(stored);
        return;
      }
      const { settings, history, limitSuggestion } = await syncHistory({ source, repo, settings: stored, today, isCurrent });
      if (!isCurrent()) return;
      const todayRecord = history[today] ?? null; const tr = computeTrend(history, today);
      stored = settings;
      const heal = repo.getHeal(today); const hoodNow = repo.getHood(today); const teaNow = repo.getTea(today);
      const solvedToday = (p: PuzzleProgress) => p.day.date === today && !!p.day.daily;
      if (settings.limitMinutes !== null) {
        const puzzleOpen = !solvedToday(hoodNow) && !solvedToday(teaNow) && healState(heal).gamesLeft > 0;
        // The puzzle alert is one of the «تذكير مخيّخ» reminders (spec § Settings), and comes once a day.
        const lowHpMinutes = todayRecord && puzzleOpen && settings.notificationsOn && settings.nudgesOn
          ? placePuzzleMinute(store, { today, totalMinutes: todayRecord.usage.totalMinutes,
              next: lowHpMinute({ usage: todayRecord.usage, taps: todayRecord.taps, limitMinutes: todayRecord.limitMinutes, heal, freeExtras: settings.extraTapsPerDay }) })
          : null;
        const streak = streaks(history, addDays(today, -1))?.current ?? 0;
        await source.applyPlan(buildInterventionPlan({ settings, trend: tr, today, streak, lowHpMinutes }));
      }
      if (!isCurrent()) return;
      const clock = nowRef.current();
      await hooks?.scheduleNudges?.(planNudges({ now: clock, opens: repo.recordOpen(clock), on: settings.notificationsOn && settings.nudgesOn, copy: copy.nudges }));
      await hooks?.afterRefresh?.({ today, settings, history, heal: repo.getHeal(today) });
      if (!isCurrent()) return;
      setState({ healToday: repo.getHeal(today), best: readBest(repo), hood: repo.getHood(today), tea: repo.getTea(today), status: 'ready', onboarded: true, accessLost: false, needsApps: false,
        syncError: false, today, settings, history, todayRecord, limitSuggestion, mood: moodFor(todayRecord?.hp ?? 100), trend: tr });
    } catch {
      if (isCurrent()) setState(s => ({ ...s, status: 'ready', today, syncError: true, limitSuggestion: null,
        ...(stored ? { settings: stored, onboarded: stored.onboardedAt !== null } : {}), todayRecord: s.today === today ? s.todayRecord : null, healToday: healToday ?? (s.today === today ? s.healToday : emptyHeal()) }));
      if (isCurrent()) cancelNudgesIfOff(stored);
    }
  }, [repo, store, source, hooks, cancelNudgesIfOff]);

  const cancelRefresh = useCallback(() => { refreshId.current++; }, []);
  useEffect(() => {
    void refresh();
    const sub = RNAppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => { cancelRefresh(); sub.remove(); };
  }, [refresh, cancelRefresh]);

  // Refresh the local day even when Home stays in the foreground across midnight.
  useEffect(() => {
    const clock = nowRef.current();
    const midnight = new Date(clock);
    midnight.setHours(24, 0, 0, 0);
    const timer = setTimeout(() => { void refresh(); }, Math.max(1000, midnight.getTime() - clock.getTime()));
    return () => clearTimeout(timer);
  }, [refresh, state.today]);

  // Home shows the evening card («نهارك حاضر») from 21:00 (D-068) and reads the hour on render: re-render then.
  useEffect(() => {
    const clock = nowRef.current();
    const evening = new Date(clock);
    evening.setHours(21, 0, 0, 0);
    if (clock.getTime() >= evening.getTime()) return;
    const timer = setTimeout(() => setState(s => ({ ...s })), evening.getTime() - clock.getTime());
    return () => clearTimeout(timer);
  }, [state.today]);

  const finishOnboarding = useCallback(async (minutes: number) => {
    try {
      const settings = repo.getSettings();
      const next = completeOnboarding(settings, toDateKey(nowRef.current()), minutes);
      if (next !== settings) repo.saveSettings(next);
      await refresh();
      return true;
    } catch {
      reportFailure();
      return false;
    }
  }, [repo, refresh, reportFailure]);

  const answerReview = useCallback(async (accept: boolean) => {
    if (state.limitSuggestion === null || state.syncError) return;
    try {
      const settings = repo.getSettings();
      const next = answerLimitReview(settings, repo.getAll(), toDateKey(nowRef.current()), accept);
      if (next === settings) return;
      // A stale card must not accept a different limit from the one it displayed.
      if (settings.limitMinutes === state.settings.limitMinutes && (!accept || next.pendingLimit?.minutes === state.limitSuggestion)) {
        repo.saveSettings(next);
      }
      await refresh();
    } catch { reportFailure(); }
  }, [repo, refresh, reportFailure, state.limitSuggestion, state.syncError, state.settings.limitMinutes]);

  const changeLimit = useCallback(async (delta: number) => {
    try { repo.saveSettings(overrideLimit(repo.getSettings(), delta, toDateKey(nowRef.current()))); await refresh(); } catch { reportFailure(); }
  }, [repo, refresh, reportFailure]);

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    try { repo.saveSettings({ ...repo.getSettings(), ...patch }); await refresh(); } catch { reportFailure(); }
  }, [repo, refresh, reportFailure]);

  const heal = useCallback(async (kind: 'game' | 'break') => {
    const today = toDateKey(nowRef.current());
    try {
      // At 100 HP nothing is granted or banked for later (D-061).
      if (isFullHp(repo.get(today)?.hp)) return 0;
      const { log, points } = grantHeal(repo.getHeal(today), kind);
      if (points > 0) repo.putHeal(today, log);
      await refresh(); return points;
    } catch { reportFailure(); return 0; }
  }, [repo, refresh, reportFailure]);

  const saveBest = useCallback((game: GameId, score: number) => {
    try {
      const isNew = repo.putBest(game, score);
      if (isNew) setState((s) => ({ ...s, best: { ...s.best, [game]: score } }));
      return isNew;
    } catch { reportFailure(); return false; }
  }, [repo, reportFailure]);

  const saveHood = useCallback((spec: HoodSpec, solve: HoodSolve) => {
    const today = toDateKey(nowRef.current());
    try {
      const next = recordHood(repo.getHood(today), today, spec, solve);
      repo.putHood(next);
      setState((s) => ({ ...s, hood: next }));
      void refresh(); // drops the low-HP puzzle alert (D-059)
      return next;
    } catch { reportFailure(); return recordHood(emptyHoodProgress(today), today, spec, solve); }
  }, [repo, refresh, reportFailure]);

  const saveTea = useCallback((spec: PuzzleSpec, solve: PuzzleSolve) => {
    const today = toDateKey(nowRef.current());
    try {
      const next = recordTea(repo.getTea(today), today, spec, solve);
      repo.putTea(next);
      setState((s) => ({ ...s, tea: next }));
      void refresh(); // drops the low-HP puzzle alert (D-059)
      return next;
    } catch { reportFailure(); return recordTea(emptyPuzzleProgress(today), today, spec, solve); }
  }, [repo, refresh, reportFailure]);

  const nowFn = useCallback(() => nowRef.current(), []);
  const value = useMemo(
    () => ({ ...state, now: nowFn, refresh, finishOnboarding, answerReview, changeLimit, updateSettings, heal, saveBest, saveHood, saveTea, source }),
    [state, refresh, finishOnboarding, answerReview, changeLimit, updateSettings, heal, saveBest, saveHood, saveTea, source, nowFn],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
