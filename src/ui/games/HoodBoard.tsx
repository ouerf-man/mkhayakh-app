import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import type { GestureResponderEvent } from 'react-native';
import { Pressable, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { BRAIN, DOT, type Cell, type HoodPuzzle } from '../../core/games/hood';
import { colors, houseFills, terrace } from '../theme';
import { useScrollLock } from '../components/Screen';
import { MiniFace } from './MiniFace';

/** A hint on the board: `because` cells get a blue ring (the reason), `cells` a yellow one (the result), `unit` a blue tint. */
export interface BoardMark { cells: number[]; unit: number[]; because: number[]; tone: 'step' | 'wrong' }

const WALL = 3;
const HAIR = 'rgba(36,22,29,0.08)';

function Brain({ size, order, celebrate }: { size: number; order: number; celebrate: boolean }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!celebrate || reduced) return;
    scale.value = withDelay(order * 90, withSequence(withTiming(1.3, { duration: 160 }), withSpring(1)));
  }, [celebrate, reduced, order, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={style}><MiniFace size={size} /></Animated.View>;
}

/** The «مخاخ الحومة» board. Tap a cell to cycle it; drag from a cell to paint (or erase) dots. Always left-to-right. */
export function HoodBoard({ puzzle, board, conflicts, mark, celebrate, onTap, onPaint }: {
  puzzle: HoodPuzzle; board: Cell[]; conflicts: Set<number>; mark: BoardMark | null; celebrate: boolean;
  onTap(i: number): void;
  /** `first` is the drag's first cell: the caller saves one undo step there. */
  onPaint(i: number, erase: boolean, first: boolean): void;
}) {
  const n = puzzle.size;
  const { width } = useWindowDimensions();
  const boardWidth = Math.min(width - 40, 380);
  const cell = (boardWidth - 8) / n;
  const ref = useRef<ComponentRef<typeof View>>(null);
  const lockScroll = useScrollLock();
  const drag = useRef({ x0: 0, y0: 0, ox: 0, oy: 0, start: -1, last: -1, erase: false, moved: false });

  const at = (x: number, y: number) => {
    const col = Math.floor((x - drag.current.ox - 4) / cell), row = Math.floor((y - drag.current.oy - 4) / cell);
    return row >= 0 && row < n && col >= 0 && col < n ? row * n + col : -1;
  };
  const measure = () => ref.current?.measureInWindow?.((x, y) => { drag.current.ox = x; drag.current.oy = y; });
  // The board takes every touch from the first moment, and turns the screen's scroll off while a finger is
  // on it (the JS responder alone loses a vertical drag to iOS's native scroll pan), so a drag never scrolls. A touch that stays put is a tap; one that moves paints dots
  // (or erases them when it started on a dot). VoiceOver and tests still reach the cells' onPress.
  const handlers = {
    onLayout: measure,
    onTouchStart: () => { lockScroll(true); measure(); },
    onTouchEnd: () => lockScroll(false),
    onTouchCancel: () => lockScroll(false),
    onStartShouldSetResponderCapture: () => true,
    onMoveShouldSetResponderCapture: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      const d = drag.current;
      d.x0 = e.nativeEvent.pageX; d.y0 = e.nativeEvent.pageY; d.moved = false;
      d.start = d.last = at(d.x0, d.y0);
      return true;
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const d = drag.current;
      const { pageX: x, pageY: y } = e.nativeEvent;
      if (!d.moved) {
        if (Math.abs(x - d.x0) + Math.abs(y - d.y0) <= 6 || d.start < 0) return;
        d.moved = true;
        d.erase = board[d.start] === DOT;
        onPaint(d.start, d.erase, true);
      }
      const i = at(x, y);
      if (i < 0 || i === d.last) return;
      d.last = i;
      onPaint(i, d.erase, false);
    },
    onResponderTerminate: () => lockScroll(false),
    onResponderRelease: () => {
      lockScroll(false);
      const d = drag.current;
      if (!d.moved && d.start >= 0) onTap(d.start);
    },
  };

  const houseDone = useMemo(() => {
    const done = new Set<number>();
    board.forEach((v, i) => { if (v === BRAIN && !conflicts.has(i)) done.add(puzzle.houses[i]!); });
    return done;
  }, [board, conflicts, puzzle.houses]);

  const order = useMemo(() => {
    const m = new Map<number, number>();
    board.forEach((v, i) => { if (v === BRAIN) m.set(i, m.size); });
    return m;
  }, [board]);

  const h = puzzle.houses;
  return (
    <View ref={ref} testID="hood-board" {...handlers}
      style={{ direction: 'ltr', alignSelf: 'center', width: boardWidth, padding: 4, borderRadius: 18, backgroundColor: colors.card,
        borderWidth: 1, borderColor: colors.border }}>
      {Array.from({ length: n }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {Array.from({ length: n }, (_, c) => {
            const i = r * n + c, k = h[i]!;
            const top = r === 0 || h[i - n] !== k, bottom = r === n - 1 || h[i + n] !== k;
            const left = c === 0 || h[i - 1] !== k, right = c === n - 1 || h[i + 1] !== k;
            const round = (a: boolean, b: boolean) => (a && b ? 10 : 0);
            const state = board[i];
            const stateName = state === BRAIN ? copy.hood.state.brain : state === DOT ? copy.hood.state.dot : copy.hood.state.empty;
            const ring = conflicts.has(i) || (mark?.tone === 'wrong' && mark.cells.includes(i)) ? colors.pinkDeep
              : mark?.tone === 'step' && mark.cells.includes(i) ? colors.sun
                : mark?.because.includes(i) ? colors.blue : null;
            return (
              <Pressable key={c} onPress={() => onTap(i)} accessibilityRole="button"
                accessibilityLabel={fill(copy.hood.cell, { r: r + 1, c: c + 1, h: k + 1, state: stateName })}
                style={{
                  width: cell, height: cell, alignItems: 'center', justifyContent: 'center', backgroundColor: houseFills[k % houseFills.length],
                  borderTopWidth: top ? WALL : 0, borderBottomWidth: bottom ? WALL : 0, borderLeftWidth: left ? WALL : 0, borderRightWidth: right ? WALL : 0,
                  borderColor: colors.card,
                  borderTopLeftRadius: round(top, left), borderTopRightRadius: round(top, right),
                  borderBottomLeftRadius: round(bottom, left), borderBottomRightRadius: round(bottom, right),
                }}>
                {/* Hairlines between cells of one house stay inside the cell, so they never cross a white wall. */}
                {(!right || !bottom) && (
                  <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0,
                    borderRightWidth: right ? 0 : 1, borderBottomWidth: bottom ? 0 : 1, borderColor: HAIR }} />
                )}
                {houseDone.has(k) && <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: terrace.petal, opacity: 0.5 }} />}
                {mark?.unit.includes(i) && (
                  <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: colors.blue, opacity: 0.1 }} />
                )}
                {state === BRAIN && <Brain size={cell * 0.74} order={order.get(i) ?? 0} celebrate={celebrate} />}
                {state === DOT && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.ink2 }} />}
                {ring && <View pointerEvents="none" testID={ring === colors.blue ? 'hood-reason' : ring === colors.sun ? 'hood-result' : undefined}
                  style={{ position: 'absolute', top: 2, bottom: 2, start: 2, end: 2, borderRadius: 8, borderWidth: 3, borderColor: ring }} />}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
