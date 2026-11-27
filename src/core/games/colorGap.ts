// colorGap.ts — CIE L*a*b* distance, so a colour cue can be checked against a visible floor (D-066).

function toLab(hex: string): [number, number, number] {
  const lin = (i: number) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
  };
  const r = lin(1), g = lin(3), b = lin(5);
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** Lightness gap ΔL* (0–100). Lightness survives colour blindness, hue does not. */
export function lightnessGap(a: string, b: string): number {
  return Math.abs(toLab(a)[0] - toLab(b)[0]);
}

/** CIE76 ΔE*ab. ~2 is barely noticeable side by side; 25+ is obvious at a glance. */
export function deltaE(a: string, b: string): number {
  const la = toLab(a), lb = toLab(b);
  return Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
}
