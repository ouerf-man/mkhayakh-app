import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, terrace, type } from '../theme';

export function SpeechBubble({ text, tail = true }: { text: string; tail?: boolean }) {
  return (
    <View style={{ borderRadius: 20, paddingVertical: 10, paddingHorizontal: 15, backgroundColor: colors.card,
      shadowColor: terrace.shadow, shadowOffset: { width: 0, height: 4 }, shadowRadius: 8, shadowOpacity: 1 }}>
      <Text style={[type.caption, { textAlign: 'center' }]}>{text}</Text>
      {tail && (
        <Svg width={18} height={11} viewBox="0 0 18 11" accessible={false}
          style={{ position: 'absolute', bottom: -9, alignSelf: 'center' }}>
          <Path d="M0 0 H18 C12 2 8 6 4 11 C5 7 3 3 0 0Z" fill={colors.card} />
        </Svg>
      )}
    </View>
  );
}
