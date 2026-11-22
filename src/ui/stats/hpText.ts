/** Keeps an unsigned «96 HP» together left-to-right inside RTL text (signed runs use formatHp). */
export function isolateHp(text: string): string {
  return text.replace(/(?<![⁦\d+−-])\d+ HP\b/g, '⁦$&⁩');
}
