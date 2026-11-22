import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { StickerChip } from '../components/StickerChip';

export type Chip = ComponentProps<typeof StickerChip> & { key: string };

/** Two chips per row, one per row with large text or a narrow screen. */
export function ChipRows({ chips, large }: { chips: Chip[]; large: boolean }) {
  const per = large ? 1 : 2;
  const rows: Chip[][] = [];
  for (let i = 0; i < chips.length; i += per) rows.push(chips.slice(i, i + per));
  return (
    <View style={{ gap: 8 }}>
      {rows.map((row) => (
        <View key={row.map((c) => c.key).join()} style={{ flexDirection: 'row', gap: 8 }}>
          {row.map(({ key, ...chip }) => <StickerChip key={key} {...chip} />)}
        </View>
      ))}
    </View>
  );
}
