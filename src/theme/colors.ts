/** Cores primitivas. Não usar direto nos componentes: use `colors` (semânticas). */
export const palette = {
  white: '#FFFFFF',
  gray50: '#F5F5F7',
  gray400: '#A1A1A6',
  gray500: '#6E6E73',
  black: '#0A0A0A',
  orange: '#FF3D00',
  orangeDark: '#D93400',
} as const;

export const colors = {
  bg: {
    page: palette.gray50,
    card: palette.white,
    inverse: palette.black,
  },
  accent: {
    default: palette.orange,
    strong: palette.orangeDark,
  },
  text: {
    primary: palette.black,
    secondary: palette.gray500,
    onInverse: palette.white,
    onInverseSecondary: palette.gray400,
    onAccent: palette.white,
  },
  border: {
    hairline: 'rgba(10,10,10,0.08)',
    hairlineInverse: 'rgba(255,255,255,0.12)',
  },
  fill: {
    inverseSubtle: 'rgba(255,255,255,0.08)',
    inverseMuted: 'rgba(255,255,255,0.12)',
    inverseActive: 'rgba(255,255,255,0.14)',
    inverseTrack: 'rgba(255,255,255,0.16)',
    track: 'rgba(10,10,10,0.12)',
    grabber: 'rgba(110,110,115,0.35)',
    scrim: 'rgba(10,10,10,0.4)',
  },
} as const;
