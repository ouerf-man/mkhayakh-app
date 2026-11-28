import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import type { PuzzleSpec } from '../../core/games/puzzleDaily';
import { createRng } from '../../core/games/rng';
import type { GameResult } from '../../core/games/rules';
import { COFFEE, EMPTY, TEA, conflicts as findConflicts, generateTea, hint as findHint, isSolved, startBoard, teaStars, type Cell, type TeaPuzzle } from '../../core/games/tea';
import { TEA_LESSONS } from '../../core/games/teaDaily';
import { tapBad, tapGood, tapSoft, tapWin } from '../haptics';
import { colors, fonts, radius, type } from '../theme';
import { GameFrame } from './GameFrame';
import { TeaBoard, type TeaBoardMark } from './TeaBoard';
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

/** The puzzle's title: shared puzzle words live in `copy.hood` (D-067). */
export function teaTitle(spec: PuzzleSpec): string {
  return spec.kind === 'daily' ? fill(copy.hood.daily, { n: spec.number })
    : spec.kind === 'extra' ? copy.hood.extra : fill(copy.hood.starter, { n: spec.lesson ?? 1, total: TEA_LESSONS.length });
}

function tipText(spec: PuzzleSpec): string {
  const lesson = spec.kind === 'starter' ? copy.tea.lessonTips[(spec.lesson ?? 1) - 1] : undefined;
  return [copy.tea.tip, copy.tea.marks, lesson].filter(Boolean).join('\n');
}

const drinkName = (v: number) => (v === TEA ? copy.tea.state.tea : copy.tea.state.coffee);

/**
 * «تاي ولا قهوة» (D-067): no countdown; finishing means solving. Quitting reports `finished: false`.
 * The board is drawn after the first frame: Sunday's 8×8 can take a while on a slow phone.
 */
export function TeaGame({ spec, showTip, onEnd }: { spec: PuzzleSpec; showTip: boolean; onEnd(r: GameResult): void }) {
  const key = `${spec.seed}:${spec.size}:${spec.grade}`;
  const [made, setMade] = useState<{ key: string; puzzle: TeaPuzzle } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => setMade({ key, puzzle: generateTea(createRng(spec.seed), spec.size, spec.grade) }), 0);
    });
    return () => { cancelAnimationFrame(frame); if (timer) clearTimeout(timer); };
  }, [key, spec.seed, spec.size, spec.grade]);
  const puzzle = made?.key === key ? made.puzzle : null;
  if (!puzzle) {
    return (
      <GameFrame game="tea" elapsed={0} onQuit={() => onEnd({ game: 'tea', score: 0, finished: false })}>
        <View testID="tea-loading" accessible accessibilityLabel={copy.tea.loading} accessibilityLiveRegion="polite"
          style={{ minHeight: 240, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <ActivityIndicator size="large" color={colors.blue} />
          <Text style={[type.caption, { color: colors.ink2, textAlign: 'center' }]}>{copy.tea.loading}</Text>
        </View>
      </GameFrame>
    );
  }
  return <TeaPlay key={key} spec={spec} puzzle={puzzle} showTip={showTip} onEnd={onEnd} />;
}

function TeaPlay({ spec, puzzle, showTip, onEnd }: { spec: PuzzleSpec; puzzle: TeaPuzzle; showTip: boolean; onEnd(r: GameResult): void }) {
  const large = useWindowDimensions().fontScale > 1.3;
  const reduced = useReducedMotion();
  const [board, setBoardState] = useState<Cell[]>(() => startBoard(puzzle));
  const boardRef = useRef(board);
  const setBoard = (next: Cell[]) => { boardRef.current = next; setBoardState(next); };
  const [history, setHistory] = useState<Cell[][]>([]);
  const [hints, setHints] = useState(0);
  const [note, setNote] = useState<{ text: string; mark: TeaBoardMark } | null>(null);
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
    const solve = { seconds: time, stars: teaStars(spec.size, time, hints), hints };
    const id = setTimeout(() => finish({ game: 'tea', score: time, finished: true, tea: { spec, solve } }), reduced ? 400 : CELEBRATE_MS);
    return () => clearTimeout(id);
    // finish and spec are stable for this puzzle; run once when solved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved]);

  const change = (next: Cell[]) => {
    if (solved) return;
    const before = boardRef.current; // read now: the updater below runs after setBoard moves the ref
    setHistory((h) => [...h.slice(-99), before]);
    setNote(null);
    setBoard(next);
    if (isSolved(puzzle, next)) { tapWin(); setSolved(true); }
  };

  const tap = (i: number) => {
    if (solved || puzzle.givens[i] !== EMPTY) return;
    const current = boardRef.current;
    const next = [...current];
    next[i] = current[i] === EMPTY ? TEA : current[i] === TEA ? COFFEE : EMPTY;
    if (next[i] === EMPTY) tapSoft();
    else if (findConflicts(puzzle, next).has(i)) tapBad();
    else tapGood();
    change(next);
  };

  const undo = () => {
    if (solved || history.length === 0) return;
    setBoard(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
    setNote(null);
    tapSoft();
  };

  const clear = () => {
    const start = startBoard(puzzle);
    if (solved || boardRef.current.every((v, i) => v === start[i])) return;
    change(start);
    tapSoft();
  };

  const help = () => {
    if (solved) return;
    const h = findHint(puzzle, boardRef.current);
    if (!h) return;
    setHints((k) => k + 1);
    tapSoft();
    if (h.kind === 'wrong') {
      setNote({ text: copy.tea.why.wrong, mark: { cells: [h.cell], unit: [], because: [], tone: 'wrong' } });
      return;
    }
    const { step } = h;
    const text = fill(copy.tea.why[step.reason], { drink: drinkName(step.value), other: drinkName(step.value === TEA ? COFFEE : TEA) });
    setNote({ text, mark: { cells: step.cells, unit: step.unit, because: step.because, tone: 'step' } });
  };

  const card = note ? { text: note.text, color: note.mark.tone === 'wrong' ? colors.pinkDeep : colors.ink, border: note.mark.tone === 'wrong' ? colors.pinkDeep : colors.sun }
    : conflicts.size > 0 ? { text: copy.tea.conflict, color: colors.pinkDeep, border: colors.pinkDeep }
      : showTip ? { text: tipText(spec), color: colors.ink2, border: colors.border }
        : null;
  const pristine = board.every((v, i) => v === puzzle.givens[i]);

  return (
    <GameFrame game="tea" elapsed={seconds} onQuit={() => finish({ game: 'tea', score: 0, finished: false })}>
      <View style={{ gap: 14 }}>
        <Text style={[type.label, { textAlign: 'center', color: colors.ink2 }]}>
          {`${teaTitle(spec)} · ${fill(copy.hood.size, { n: spec.size })}`}
        </Text>
        <TeaBoard puzzle={puzzle} board={board} conflicts={conflicts} mark={note?.mark ?? null} celebrate={solved} onTap={tap} />
        {card && (
          <View accessibilityLiveRegion="polite" style={{ padding: 12, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: card.border }}>
            <Text style={[type.caption, { color: card.color, textAlign: 'center' }]}>{card.text}</Text>
          </View>
        )}
        <View style={{ flexDirection: large ? 'column' : 'row', gap: 10 }}>
          <ToolButton label={copy.hood.undo} onPress={undo} disabled={solved || history.length === 0} large={large} />
          <ToolButton label={copy.hood.clear} onPress={clear} disabled={solved || pristine} large={large} />
          <ToolButton label={copy.hood.hint} onPress={help} disabled={solved} large={large} accent />
        </View>
      </View>
    </GameFrame>
  );
}
