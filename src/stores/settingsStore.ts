import { create } from 'zustand';

/**
 * Configurações (linha única da tabela settings). Em memória até o banco entrar (passo 4).
 */
export type WeightUnit = 'kg' | 'lb';

type Settings = {
  userName: string;
  /** Início do uso do app (para "Usando o Reps desde dezembro"). */
  createdAt: number;
  kcalGoal: number;
  proteinGoalG: number;
  weeklyWorkoutGoal: number;
  defaultRestSeconds: number;
  weightUnit: WeightUnit;
};

type SettingsState = Settings & {
  update: (patch: Partial<Settings>) => void;
};

export const useSettingsStore = create<SettingsState>((set) => ({
  userName: 'Sávio',
  createdAt: Date.now() - 100 * 24 * 60 * 60 * 1000,
  kcalGoal: 2600,
  proteinGoalG: 180,
  weeklyWorkoutGoal: 5,
  defaultRestSeconds: 90,
  weightUnit: 'kg',
  update: (patch) => set(patch),
}));
