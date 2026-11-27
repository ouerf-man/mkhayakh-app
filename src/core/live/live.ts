/** Texts the camera-bar display needs (D-064). Native code fills `{hp}` and `{n}`. */
export interface LiveText {
  /** Android notification title, e.g. «مخيّخ: {hp} HP». */
  title: string;
  /** Shown instead of the number when the iOS activity got no update for 30 min. */
  stale: string;
  /** Prefix before the last-update time on iOS («تحدّث» 14:05). */
  updated: string;
  /** Android status-bar chip, at most 7 characters: minutes left / minutes over. */
  chipLeft: string;
  chipOver: string;
}

export interface LivePayload { on: boolean; from: number | null; text: LiveText }

/** Tracked minutes from which the camera bar shows (80 % of the limit, the same minute as the 80 % alert). */
export function liveFrom(limitMinutes: number | null): number | null {
  return limitMinutes === null || limitMinutes <= 0 ? null : Math.max(1, Math.ceil(limitMinutes * 0.8));
}

/** The `live` block of the widget payload: native code shows the camera bar once today's minutes reach `from`. */
export function livePayload(o: { on: boolean; limitMinutes: number | null; text: LiveText }): LivePayload {
  const from = liveFrom(o.limitMinutes);
  return { on: o.on && from !== null, from, text: { ...o.text } };
}

/** Status-bar chip text (Android Live Update): kept to 7 characters so the chip never cuts it. */
export function chipText(text: Pick<LiveText, 'chipLeft' | 'chipOver'>, minutesLeft: number): string {
  const n = String(Math.min(999, Math.abs(minutesLeft)));
  return (minutesLeft > 0 ? text.chipLeft : text.chipOver).replace('{n}', n).slice(0, 7);
}
