import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { GameId } from '../../core/types';
import { colors } from '../theme';

export function GameIcon({ game }: { game: GameId }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={colors.blue} strokeWidth={1.8}>
      {game === 'focus' && <><Path d="M2 12 Q12 1 22 12 Q12 23 2 12 Z" /><Circle cx={12} cy={12} r={3} /></>}
      {game === 'math' && <><Path d="M5 9 H19 M5 15 H19 M12 3 V7 M10 5 H14 M10 20 H14" /></>}
      {game === 'memory' && [3, 13].flatMap((x) => [3, 13].map((y) => <Rect key={`${x}:${y}`} x={x} y={y} width={7} height={7} rx={2} />))}
      {game === 'odd' && <><Circle cx={10} cy={10} r={6} /><Path d="M14.5 14.5 L21 21" /></>}
    </Svg>
  );
}
