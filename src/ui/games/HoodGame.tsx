import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { BRAIN, DOT, EMPTY, conflicts as findConflicts, generateHood, hint as findHint, isSolved, stars, type Cell } from '../../core/games/hood';
import { HOOD_LESSONS, type HoodSpec } from '../../core/games/hoodDaily';
import { createRng } from '../../core/games/rng';
import type { GameResult } from '../../core/games/rules';
import { tapBad, tapGood, tapSoft, tapWin } from '../haptics';
import { colors, fonts, radius, type } from '../theme';
import { GameFrame } from './GameFrame';
import { HoodBoard, type BoardMark } from './HoodBoard';
import { useStopwatch } from './useStopwatch';

const CELEBRATE_MS = 1300;

function ToolButton({ label, onPress, disabled, large, accent = false }: { label: string; onPress(): void; disabled: boolean; large: boolean; accent?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ flex: large ? 0 : 1, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill,
        alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : 1, borderWidth: 1,
        borderColor: accent ? colors.sun : colors.border, backgroundColor: pressed ? colors.blueSoft : colors.card })}>
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink }}>{label}</Text>
    </Pressable>
  );
}

export function hoodTitle(spec: HoodSpec): string {
  return spec.kind === 'daily' ? fill(copy.hood.daily, { n: spec.number })
    : spec.kind === 'extra' ? copy.hood.extra : fill(copy.hood.starter, { n: spec.lesson ?? 1, total: HOOD_LESSONS.length });
}

/** The tip card: how to tap, plus the new step a learning puzzle teaches (D-051). */
function tipText(spec: HoodSpec): string {
  const lesson = spec.kind === 'starter' ? copy.hood.lessonTips[(spec.lesson ?? 1) - 1] : undefined;
  return lesson ? `${copy.hood.tip}\n${lesson}` : copy.hood.tip;
}

/** «مخاخ الحومة» (D-048): no countdown; finishing means solving. Quitting reports `finished: false`. */
export function HoodGame({ spec, showTip, onEnd }: { spec: HoodSpec; showTip: boolean; onEnd(r: GameResult): void }) {
  const large = useWindowDimensions().fontScale > 1.3;
  const reduced = useReducedMotion();
  const puzzle = useMemo(() => generateHood(createRng(spec.seed), spec.size, spec.grade), [spec.seed, spec.size, spec.grade]);
  const [board, setBoardState] = useState<Cell[]>(() => Array(spec.size * spec.size).fill(EMPTY));
  // Drags fire faster than renders: handlers read and write the latest board through this ref.
  const boardRef = useRef(board);
  const setBoard = (next: Cell[]) => { boardRef.current = next; setBoardState(next); };
  const [history, setHistory] = useState<Cell[][]>([]);
  const [hints, setHints] = useState(0);
  const [note, setNote] = useState<{ text: string; mark: BoardMark } | null>(null);
  const [solved, setSolved] = useState(false);
  const { seconds, read } = useStopwatch(!solved);
  const conflicts = useMemo(() => findConflicts(puzzle, board), [puzzle, board]);
  const done = useRef(false);

  const finish = (result: GameResult) => {
    if (done.current) return;
    done.current = true;
    onEnd(result);
  };

  useEffect(() => {
    if (!solved) return;
    const time = read();
    const solve = { seconds: time, stars: stars(spec.size, time, hints), hints };
    const id = setTimeout(() => finish({ game: 'hood', score: time, finished: true, hood: { spec, solve } }), reduced ? 400 : CELEBRATE_MS);
    return () => clearTimeout(id);
    // finish and spec are stable for this puzzle; run once when solved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved]);

  const change = (next: Cell[], saveUndo: boolean) => {
    if (solved) return;
    const before = boardRef.current;
    if (saveUndo) setHistory((h) => [...h.slice(-99), before]);
    setNote(null);
    setBoard(next);
    if (isSolved(puzzle, next) && findConflicts(puzzle, next).size === 0) { tapWin(); setSolved(true); }
  };

  const tap = (i: number) => {
    if (solved) return;
    const current = boardRef.current;
    const next = [...current];
    next[i] = current[i] === EMPTY ? DOT : current[i] === DOT ? BRAIN : EMPTY;
    if (next[i] === BRAIN) {
      if (findConflicts(puzzle, next).has(i)) tapBad(); else tapGood();
    } else tapSoft();
    change(next, true);
  };

  const paint = (i: number, erase: boolean, first: boolean) => {
    if (solved) return;
    const current = boardRef.current;
    if (first) setHistory((h) => [...h.slice(-99), current]);
    if (current[i] !== (erase ? DOT : EMPTY)) return;
    const next = [...current];
    next[i] = erase ? EMPTY : DOT;
    tapSoft();
    setNote(null);
    setBoard(next);
  };

  const undo = () => {
    if (solved || history.length === 0) return;
    setBoard(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
    setNote(null);
    tapSoft();
  };

  const clear = () => {
    if (solved || boardRef.current.every((v) => v === EMPTY)) return;
    change(Array(spec.size * spec.size).fill(EMPTY), true);
    tapSoft();
  };

  const help = () => {
    if (solved) return;
    const h = findHint(puzzle, boardRef.current);
    if (!h) return;
    setHints((n) => n + 1);
    tapSoft();
    if (h.kind === 'step') setNote({ text: copy.hood.why[h.step.reason], mark: { cells: h.step.cells, unit: h.step.unit, because: h.step.because, tone: 'step' } });
    else setNote({ text: copy.hood.why[h.kind], mark: { cells: [h.cell], unit: [], because: [], tone: 'wrong' } });
  };

  const card = note ? { text: note.text, color: note.mark.tone === 'wrong' ? colors.pinkDeep : colors.ink, border: note.mark.tone === 'wrong' ? colors.pinkDeep : colors.sun }
    : conflicts.size > 0 ? { text: copy.hood.conflict, color: colors.pinkDeep, border: colors.pinkDeep }
      : showTip ? { text: tipText(spec), color: colors.ink2, border: colors.border }
        : null;

  return (
    <GameFrame game="hood" elapsed={seconds} onQuit={() => finish({ game: 'hood', score: 0, finished: false })}>
      <View style={{ gap: 14 }}>
        <Text style={[type.label, { textAlign: 'center', color: colors.ink2 }]}>
          {`${hoodTitle(spec)} · ${fill(copy.hood.size, { n: spec.size })}`}
        </Text>
        <HoodBoard puzzle={puzzle} board={board} conflicts={conflicts} mark={note?.mark ?? null} celebrate={solved}
          onTap={tap} onPaint={paint} />
        {card && (
          <View accessibilityLiveRegion="polite" style={{ padding: 12, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: card.border }}>
            <Text style={[type.caption, { color: card.color, textAlign: 'center' }]}>{card.text}</Text>
          </View>
        )}
        <View style={{ flexDirection: large ? 'column' : 'row', gap: 10 }}>
          <ToolButton label={copy.hood.undo} onPress={undo} disabled={solved || history.length === 0} large={large} />
          <ToolButton label={copy.hood.clear} onPress={clear} disabled={solved || board.every((v) => v === EMPTY)} large={large} />
          <ToolButton label={copy.hood.hint} onPress={help} disabled={solved} large={large} accent />
        </View>
      </View>
    </GameFrame>
  );
}
