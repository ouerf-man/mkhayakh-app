import { Text, View } from 'react-native';
import { colors, radius, type } from '../theme';

export function TipCard({ title, lines }: { title: string; lines: string[] }) {
  return (
    <View style={{ padding: 12, borderRadius: radius.lg, backgroundColor: colors.blueSoft, gap: 6 }}>
      <Text style={[type.cardTitle, { color: colors.blueDark }]}>{title}</Text>
      {lines.map((line) => <Text key={line} style={type.body}>{line}</Text>)}
    </View>
  );
}
