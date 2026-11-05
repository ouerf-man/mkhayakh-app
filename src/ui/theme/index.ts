import type { TextStyle } from 'react-native';
import { getLanguage, isRtl } from '../../core/copy';
import type { Mood } from '../../core/types';

export const colors = {
  bg: '#FBF6EE', card: '#FFFFFF', ink: '#24161D', ink2: '#6B5A62', border: '#E9DFD3',
  blue: '#1D5C9E', blueDark: '#174A80', blueSoft: '#DCE8F6', pinkDeep: '#B8386E', sun: '#F2B33D',
  focusRed: '#C62828', focusPurple: '#6A3FA0', oddPink: '#EFA0BC',
  wall: '#F3EADB', jasmineStem: '#7E9A5A',
  blush: '#E86A97', sweat: '#6FB6E8', rotSpot: '#8E9A55', rotInk: '#33380F', yogurtInk: '#2C320C', daySky: '#CFE3F5', daySea: '#7FB2E5', duskSky: '#EAD8C3', duskSea: '#9DB7CF', nightSky: '#1C2440', nightSea: '#2A3558', moon: '#F5EEE6',
} as const;

export const moodColors: Record<Mood, { fill: string; stroke: string }> = {
  happy: { fill: '#F4A6C1', stroke: '#B34A72' },
  ok: { fill: '#F2BDCB', stroke: '#B85E7C' },
  tired: { fill: '#E8C0B0', stroke: '#A86A5A' },
  rotting: { fill: '#BCC78C', stroke: '#6E7A3A' },
  yogurt: { fill: '#A6B373', stroke: '#5E6A2E' },
};

export const fonts = {
  display: 'BalooBhaijaan2_800ExtraBold',
  displaySemi: 'BalooBhaijaan2_600SemiBold',
  body: 'IBMPlexSansArabic_400Regular',
  bodyMedium: 'IBMPlexSansArabic_500Medium',
  bodySemi: 'IBMPlexSansArabic_600SemiBold',
} as const;

const writingDirection = isRtl(getLanguage()) ? 'rtl' : 'ltr';
const t = (fontFamily: string, fontSize: number, lineHeight: number): TextStyle => ({
  fontFamily, fontSize, lineHeight, color: colors.ink, writingDirection,
});

export const type = {
  hp: t(fonts.display, 64, 88),
  display: t(fonts.display, 32, 40),
  title: t(fonts.displaySemi, 22, 30),
  body: t(fonts.body, 17, 26),
  bodyStrong: t(fonts.bodySemi, 17, 26),
  caption: t(fonts.bodyMedium, 14, 20),
  micro: t(fonts.bodyMedium, 12, 16),
} satisfies Record<string, TextStyle>;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 10, md: 16, lg: 20, xl: 28, pill: 999 } as const;
