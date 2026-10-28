import { Text, View } from 'react-native';
import { colors, type } from '../theme';

export function SpeechBubble({ text }: { text: string }) {
  return (
    <View style={{ position: 'absolute', top: 18, start: 16, width: 200, backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 18, borderBottomStartRadius: 4, paddingVertical: 10, paddingHorizontal: 14 }}>
      <Text style={[type.caption, { fontSize: 15, lineHeight: 24, width: '100%', textAlign: 'center' }]}>{text}</Text>
    </View>
  );
}
