import { copy } from '../../core/copy';
import { fill, formatHp } from '../../core/copy/copy';
import type { TipId } from '../../core/insights/tips';

export function tipText(id: TipId, streak: number): string {
  return id === 'streak' ? fill(copy.stats.tips.streak, { n: streak }) : formatHp(copy.stats.tips[id]);
}
