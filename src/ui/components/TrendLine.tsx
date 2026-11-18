import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, night, type } from '../theme';

export function TrendLine({ text, up, dark = false }: { text: string; up: boolean | null; dark?: boolean }) {
  const palette = dark ? night : colors;
  const color = up === null ? palette.ink2 : up ? palette.blue : palette.pinkDeep;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5 }}>
      {up !== null && (
        <Svg width={11} height={11} viewBox="0 0 12 12" accessible={false}>
          <Path d={up ? 'M6 2 11 10H1Z' : 'M1 2H11L6 10Z'} fill={color} />
        </Svg>
      )}
      <Text style={[type.caption, { color, flexShrink: 1, textAlign: 'center' }]}>{text}</Text>
    </View>
  );
}
