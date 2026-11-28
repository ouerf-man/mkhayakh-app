import Svg, { Ellipse, Path } from 'react-native-svg';

/** Illustration colours for the two pieces (D-067 mockup). Not UI tokens: never used for text. */
const ART = {
  glass: '#FDF3DE', tea: '#E09A2B', foam: '#F7DFA6', teaLine: '#8A5A12', nut: '#F5E9CC',
  cup: '#7A4A33', coffee: '#3B2116', cupLine: '#4A2A1B', shine: '#B98463',
} as const;

/** A small Tunisian tea glass with pine nuts: tall, amber. */
export function TeaGlass({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M12 6h16l-2.4 27.2a2 2 0 0 1-2 1.8h-7.2a2 2 0 0 1-2-1.8z" fill={ART.glass} stroke={ART.teaLine} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M13.1 13h13.8l-1.8 20a1.4 1.4 0 0 1-1.4 1.2h-7.4a1.4 1.4 0 0 1-1.4-1.2z" fill={ART.tea} />
      <Path d="M13.1 13h13.8l-.3 3.2H13.4z" fill={ART.foam} />
      <Ellipse cx={17} cy={12} rx={1.9} ry={1.1} fill={ART.nut} stroke={ART.teaLine} strokeWidth={0.9} rotation={-20} origin="17, 12" />
      <Ellipse cx={20.6} cy={11.4} rx={1.9} ry={1.1} fill={ART.nut} stroke={ART.teaLine} strokeWidth={0.9} rotation={15} origin="20.6, 11.4" />
      <Ellipse cx={23.8} cy={12.3} rx={1.9} ry={1.1} fill={ART.nut} stroke={ART.teaLine} strokeWidth={0.9} rotation={-8} origin="23.8, 12.3" />
      <Path d="M12 6h16" stroke={ART.teaLine} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

/** A fenjen coffee cup with a handle: short, dark brown. */
export function Fenjen({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M27 16.5h2.5a4 4 0 0 1 0 8H27" fill="none" stroke={ART.cupLine} strokeWidth={2.4} />
      <Path d="M8 14h20v9.5a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8z" fill={ART.cup} stroke={ART.cupLine} strokeWidth={2} strokeLinejoin="round" />
      <Ellipse cx={18} cy={14} rx={10} ry={2.6} fill={ART.coffee} stroke={ART.cupLine} strokeWidth={2} />
      <Path d="M11 20.5h14" stroke={ART.shine} strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M6 33h24" stroke={ART.cupLine} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}
