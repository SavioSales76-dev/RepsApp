import { useSettings, type Settings } from '@/db/queries';

type WeightUnit = Settings['weightUnit'];

import { formatDecimal } from './format';

/** Peso fica sempre em kg no banco; a conversão é só na exibição. */
const LB_PER_KG = 2.2046226218;

export function toUnit(kg: number, unit: WeightUnit) {
  return unit === 'kg' ? kg : kg * LB_PER_KG;
}

/** Passo do stepper de carga: 2,5 kg ou 5 lb, em kg. */
export function weightStepKg(unit: WeightUnit) {
  return unit === 'kg' ? 2.5 : 5 / LB_PER_KG;
}

/** lb arredonda para 0,5 (as anilhas não têm casas a mais). */
function round(value: number, unit: WeightUnit) {
  return unit === 'kg' ? value : Math.round(value * 2) / 2;
}

/** Formatadores na unidade escolhida no Perfil. */
export function useWeight() {
  const unit = useSettings().weightUnit;
  const number = (kg: number) => formatDecimal(round(toUnit(kg, unit), unit));
  return {
    unit,
    stepKg: weightStepKg(unit),
    /** "62,5" */
    number,
    /** "62,5 kg" */
    format: (kg: number) => `${number(kg)} ${unit}`,
    /** "+2,5 kg" */
    delta: (kg: number) => `${kg > 0 ? '+' : kg < 0 ? '−' : ''}${number(Math.abs(kg))} ${unit}`,
  };
}
