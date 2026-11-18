import { Text, View } from 'react-native';
import { Sticker, type StickerName } from '../art';
import { colors, radius, type } from '../theme';

export function StickerChip({ icon, label, value }: { icon: StickerName; label: string; value: string }) {
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', padding: 10, gap: 6, borderRadius: radius.md, backgroundColor: colors.card }}>
      <Sticker name={icon} size={36} />
      <View style={{ flex: 1 }}>
        <Text style={[type.label, { color: colors.ink2 }]}>{label}</Text>
        <Text style={type.cardTitle}>{value}</Text>
      </View>
    </View>
  );
}
