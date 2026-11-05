import { useWindowDimensions, Text, View } from 'react-native';
import { colors, type } from '../theme';

export function SpeechBubble({ text }: { text: string }) {
  const large = useWindowDimensions().fontScale > 1.3;
  return (
    <View style={{ position: large ? 'relative' : 'absolute', top: large ? 0 : 18, start: large ? 0 : 16, width: large ? '90%' : 200, backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 18, borderBottomStartRadius: 4, paddingVertical: 10, paddingHorizontal: 14 }}>
      <Text style={[type.caption, { fontSize: 15, lineHeight: 24, width: '100%', textAlign: 'center' }]}>{text}</Text>
    </View>
  );
}
