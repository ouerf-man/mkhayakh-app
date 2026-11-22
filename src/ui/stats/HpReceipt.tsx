import { Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { fill, formatHp } from '../../core/copy/copy';
import type { ReceiptLine } from '../../core/score/score';
import { colors, radius, type } from '../theme';
import { isolateHp } from './hpText';

function label(line: ReceiptLine): string {
  const r = copy.stats.receipt;
  const n = line.count ?? 0;
  switch (line.key) {
    case 'minutes': return fill(r.minutes, { n });
    case 'night': return fill(r.night, { n });
    case 'opens': return fill(r.opens, { n });
    case 'back': return fill(r.back, { n });
    case 'extra': return fill(r.extra, { n });
    default: return r[line.key];
  }
}

function Row({ name, value, color = colors.ink, strong = false }: { name: string; value: string; color?: string; strong?: boolean }) {
  return (
    <View accessible style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 28 }}>
      <Text style={[strong ? type.bodyStrong : type.caption, { flexShrink: 1 }]}>{name}</Text>
      <Text style={[strong ? type.bodyStrong : type.caption, { color }]}>{value}</Text>
    </View>
  );
}

/** Why today's HP is what it is: the score's own parts (D-052), so the lines add up to the total. */
export function HpReceipt({ lines, hp }: { lines: ReceiptLine[]; hp: number }) {
  const r = copy.stats.receipt;
  return (
    <View style={{ padding: 12, borderRadius: radius.lg, backgroundColor: colors.card, gap: 2 }}>
      <Text style={[type.cardTitle, { marginBottom: 4 }]}>{isolateHp(fill(r.title, { hp }))}</Text>
      <Row name={r.start} value="100" color={colors.ink2} />
      {lines.map((line) => (
        <Row key={line.key} name={isolateHp(label(line))}
          value={formatHp(line.points > 0 ? r.plus : r.minus, { n: Math.abs(line.points) })}
          color={line.points > 0 ? colors.blue : colors.pinkDeep} />
      ))}
      <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 4 }} />
      <Row name={r.total} value={isolateHp(fill(r.totalValue, { hp }))} strong />
    </View>
  );
}
