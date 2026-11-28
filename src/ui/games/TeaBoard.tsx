import { useEffect, useMemo } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { COFFEE, EMPTY, TEA, lines, type Cell, type TeaPuzzle } from '../../core/games/tea';
import { colors, fonts, terrace } from '../theme';
import { Fenjen, TeaGlass } from './TeaIcons';

/** A hint on the board: `because` → blue ring, `cells` → yellow ring (pink when `tone` is 'wrong'), `unit` → blue tint. */
export interface TeaBoardMark { cells: number[]; unit: number[]; because: number[]; tone: 'step' | 'wrong' }

const CHIP = 22;

function Piece({ value, size, order, celebrate }: { value: Cell; size: number; order: number; celebrate: boolean }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!celebrate || reduced) return;
    scale.value = withDelay(order * 45, withSequence(withTiming(1.25, { duration: 150 }), withSpring(1)));
  }, [celebrate, reduced, order, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={style}>{value === TEA ? <TeaGlass size={size} /> : <Fenjen size={size} />}</Animated.View>;
}

/** The «تاي ولا قهوة» board (D-067). Tap a cell to cycle it. Always left-to-right. */
export function TeaBoard({ puzzle, board, conflicts, mark, celebrate, onTap }: {
  puzzle: TeaPuzzle; board: Cell[]; conflicts: Set<number>; mark: TeaBoardMark | null; celebrate: boolean; onTap(i: number): void;
}) {
  const n = puzzle.size;
  const { width } = useWindowDimensions();
  const boardWidth = Math.min(width - 40, 380);
  const cell = (boardWidth - 8) / n;

  // A full line with no conflict gets the jasmine tint.
  const done = useMemo(() => {
    const out = new Set<number>();
    for (const cells of lines(n)) if (cells.every((i) => board[i] !== EMPTY && !conflicts.has(i))) cells.forEach((i) => out.add(i));
    return out;
  }, [board, conflicts, n]);

  const label = (i: number) => {
    const r = Math.floor(i / n), c = i % n, v = board[i];
    const state = v === TEA ? copy.tea.state.tea : v === COFFEE ? copy.tea.state.coffee : copy.tea.state.empty;
    const parts = [fill(copy.tea.cell, { r: r + 1, c: c + 1, state })];
    if (puzzle.givens[i] !== EMPTY) parts.push(copy.tea.locked);
    if (conflicts.has(i)) parts.push(copy.tea.conflictCell);
    for (const m of puzzle.marks) {
      if (m.a !== i && m.b !== i) continue;
      const o = m.a === i ? m.b : m.a;
      parts.push(fill(m.same ? copy.tea.mark.same : copy.tea.mark.diff, { r: Math.floor(o / n) + 1, c: (o % n) + 1 }));
    }
    return parts.join(' · ');
  };

  return (
    <View testID="tea-board" style={{ direction: 'ltr', alignSelf: 'center', width: boardWidth, padding: 4, borderRadius: 18,
      backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }}>
      {Array.from({ length: n }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {Array.from({ length: n }, (_, c) => {
            const i = r * n + c, v = board[i]!;
            const locked = puzzle.givens[i] !== EMPTY;
            const wrong = conflicts.has(i) || (mark?.tone === 'wrong' && mark.cells.includes(i));
            const ring = wrong ? colors.pinkDeep : mark?.tone === 'step' && mark.cells.includes(i) ? colors.sun : mark?.because.includes(i) ? colors.blue : null;
            const testID = ring === colors.pinkDeep ? 'tea-wrong' : ring === colors.sun ? 'tea-result' : ring === colors.blue ? 'tea-reason' : undefined;
            return (
              <Pressable key={c} onPress={() => onTap(i)} accessibilityRole="button" accessibilityLabel={label(i)}
                accessibilityState={{ disabled: locked }}
                style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: locked ? colors.bg : colors.card,
                  borderRightWidth: c === n - 1 ? 0 : 1, borderBottomWidth: r === n - 1 ? 0 : 1, borderColor: colors.border }}>
                {done.has(i) && <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: terrace.petal, opacity: 0.5 }} />}
                {mark?.unit.includes(i) && <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: colors.blue, opacity: 0.1 }} />}
                {v !== EMPTY && <Piece value={v} size={cell * 0.7} order={r + c} celebrate={celebrate} />}
                {ring && <View pointerEvents="none" testID={testID}
                  style={{ position: 'absolute', top: 3, bottom: 3, start: 3, end: 3, borderRadius: 10, borderWidth: 3, borderColor: ring }} />}
              </Pressable>
            );
          })}
        </View>
      ))}
      {puzzle.marks.map((m) => {
        const r = Math.floor(m.a / n), c = m.a % n, right = m.b === m.a + 1;
        const left = 4 + (right ? (c + 1) * cell : c * cell + cell / 2) - CHIP / 2;
        const top = 4 + (right ? r * cell + cell / 2 : (r + 1) * cell) - CHIP / 2;
        return (
          <View key={`${m.a}-${m.b}`} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
            style={{ position: 'absolute', left, top, width: CHIP, height: CHIP, borderRadius: CHIP / 2, backgroundColor: colors.card,
              borderWidth: 1.5, borderColor: colors.ink2, alignItems: 'center', justifyContent: 'center' }}>
            <Text allowFontScaling={false} style={{ fontFamily: fonts.bodySemi, fontSize: 14, lineHeight: 16, color: colors.ink }}>{m.same ? '=' : '≠'}</Text>
          </View>
        );
      })}
    </View>
  );
}
