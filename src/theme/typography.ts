import type { TextStyle } from 'react-native';

import { fontFamily } from './fonts';

/** Tracking do Figma em % convertido para pontos do RN. */
/** Tracking do Figma (%) em pontos do RN. */
export const tracking = (percent: number, fontSize: number) => (percent * fontSize) / 100;

const base: TextStyle = { includeFontPadding: false };

export const typography = {
  display: { ...base, fontFamily: fontFamily.unboundedBlack, fontSize: 72, lineHeight: 72, letterSpacing: tracking(-4, 72) },
  h1: { ...base, fontFamily: fontFamily.unboundedBold, fontSize: 40, lineHeight: 44, letterSpacing: tracking(-3, 40) },
  h2: { ...base, fontFamily: fontFamily.unboundedSemiBold, fontSize: 24, lineHeight: 29, letterSpacing: tracking(-2, 24) },
  h3: { ...base, fontFamily: fontFamily.interSemiBold, fontSize: 17, lineHeight: 22, letterSpacing: tracking(-1.5, 17) },
  body: { ...base, fontFamily: fontFamily.interRegular, fontSize: 17, lineHeight: 24, letterSpacing: tracking(-1, 17) },
  small: { ...base, fontFamily: fontFamily.interRegular, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  label: { ...base, fontFamily: fontFamily.interSemiBold, fontSize: 15, lineHeight: 20, letterSpacing: tracking(-0.5, 15) },
  /** Números de destaque em 24 (mesma métrica do H2, outros pesos). */
  number24Bold: { ...base, fontFamily: fontFamily.unboundedBold, fontSize: 24, lineHeight: 29, letterSpacing: tracking(-2, 24) },
  /** Números grandes do card da série (métrica do H1). */
  number40Black: { ...base, fontFamily: fontFamily.unboundedBlack, fontSize: 40, lineHeight: 44, letterSpacing: tracking(-3, 40) },
  /** Letra da ficha no selo de 44 (métrica do H3). */
  letter17Black: { ...base, fontFamily: fontFamily.unboundedBlack, fontSize: 17, lineHeight: 22, letterSpacing: tracking(-1.5, 17) },
  number24Black: { ...base, fontFamily: fontFamily.unboundedBlack, fontSize: 24, lineHeight: 29, letterSpacing: tracking(-2, 24) },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

/** Para números que mudam (séries, cargas, kcal, timer). */
export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] };
