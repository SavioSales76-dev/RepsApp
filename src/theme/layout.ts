import { Easing } from 'react-native-reanimated';

export const radius = {
  full: 999,
  sheet: 47,
  hero: 46,
  alert: 44,
  set: 40,
  bar: 32,
  card: 28,
  inner: 24,
  sheetItem: 23,
  tile: 18,
  field: 16,
  control: 12,
} as const;

/** Cantos concêntricos: raio interno = max(4, raio externo − padding). */
export const innerRadius = (outer: number, padding: number) => Math.max(4, outer - padding);

export const space = {
  screen: 16,
  block: 16,
  cardPadding: 16,
  heroPadding: 20,
} as const;

/** Área de toque mínima. */
export const minTouch = 44;

export const motion = {
  /** cubic-bezier(0.23, 1, 0.32, 1): ease-out forte para entradas. */
  easeOut: Easing.bezier(0.23, 1, 0.32, 1),
  pressScale: 0.97,
  pressInMs: 100,
  pressOutMs: 160,
  /** Entradas de conteúdo (saída sempre mais rápida). */
  enterMs: 260,
  exitMs: 160,
  /** Distância curta das entradas: o elemento "assenta", não viaja. */
  enterOffset: 8,
  /**
   * Mola sem quique (amortecimento crítico: 2·√stiffness) para o que se move na tela:
   * indicador de aba, barras de progresso.
   */
  spring: { damping: 40, stiffness: 400, mass: 1 },
} as const;

export const shadow = {
  floating: '0px 12px 16px rgba(0,0,0,0.18), 0px 1px 1px rgba(0,0,0,0.08)',
} as const;
