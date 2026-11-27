import Svg, { Circle, G, Path } from 'react-native-svg';
import { colors, moodColors } from '../theme';
import { ODD_TILT_DEG, type OddVariant } from '../../core/games/odd';

const LOBES: [number, number, number][] = [[-28, -10, 22], [0, -22, 24], [28, -10, 22], [-20, 14, 22], [20, 14, 22]];

/** odd = undefined → the normal face; otherwise the face differs by `odd` (D-066). */
export function MiniFace({ size, odd }: { size: number; odd?: OddVariant }) {
  const fill = odd === 'shade' ? colors.oddPink : moodColors.happy.fill;
  return (
    <Svg width={size} height={size} viewBox="-64 -60 128 128">
      <G rotation={odd === 'tilt' ? ODD_TILT_DEG : 0} origin="0, -5">
        <G stroke={moodColors.happy.stroke} strokeWidth={5} fill={fill}>{LOBES.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} />)}</G>
        <G fill={fill}>{LOBES.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} />)}<Circle cx={0} cy={6} r={24} /></G>
        {odd === 'eyes'
          ? (<><Circle cx={-10} cy={3} r={5} fill={colors.ink} /><Circle cx={10} cy={3} r={5} fill={colors.ink} /></>)
          : <Path d="M-16 4 q6 -8 12 0 M4 4 q6 -8 12 0" stroke={colors.ink} strokeWidth={4} fill="none" strokeLinecap="round" />}
        <Path d={odd === 'frown' ? 'M-10 20 q10 -11 20 0' : 'M-10 14 q10 11 20 0'} stroke={colors.ink} strokeWidth={4} fill="none" strokeLinecap="round" />
      </G>
      {odd !== 'sparkle' && <Path d="M44 -42 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill={colors.sun} />}
    </Svg>
  );
}
