import { create } from 'zustand';

import { lastSessionAt, seedPlans } from '@/lib/mockData';

/**
 * Fichas em memória, com os dados do Figma.
 * Provisório: quando o banco entrar (passo 4), vira workout_plans + plan_exercises.
 */

export type PlanExercise = {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weightKg: number;
  restSeconds: number;
};

export type WorkoutPlan = {
  id: string;
  letter: string;
  name: string;
  /** Dias sugeridos (0 = domingo). Opcional: o treino do dia segue o rodízio. */
  weekdays: number[];
  position: number;
  /** Última sessão concluída desta ficha. */
  lastDoneAt: number | null;
  exercises: PlanExercise[];
};

type PlansState = {
  plans: WorkoutPlan[];
  /** Move o exercício de `from` para `to` dentro da ficha. */
  moveExercise: (planId: string, from: number, to: number) => void;
  /** Cria uma ficha vazia com a próxima letra e devolve o id. */
  createPlan: () => string;
};

export const usePlansStore = create<PlansState>((set, get) => ({
  plans: seedPlans.map((p) => ({ ...p, lastDoneAt: lastSessionAt(p.id) })),

  moveExercise: (planId, from, to) =>
    set((s) => ({
      plans: s.plans.map((p) => {
        if (p.id !== planId || from === to) return p;
        const exercises = [...p.exercises];
        const [moved] = exercises.splice(from, 1);
        exercises.splice(to, 0, moved);
        return { ...p, exercises };
      }),
    })),

  createPlan: () => {
    const { plans } = get();
    const position = plans.length;
    const letter = String.fromCharCode(65 + position);
    const id = `p${Date.now()}`;
    set({
      plans: [...plans, { id, letter, name: 'Nova ficha', weekdays: [], position, lastDoneAt: null, exercises: [] }],
    });
    return id;
  },
}));

/** Fichas na ordem do rodízio, começando pela que vem depois de `planId`. */
export function rotationAfter(plans: WorkoutPlan[], planId: string) {
  const sorted = [...plans].sort((a, b) => a.position - b.position);
  const i = sorted.findIndex((p) => p.id === planId);
  return [...sorted.slice(i + 1), ...sorted.slice(0, Math.max(0, i))];
}

/** Estimativa de duração: execução (~1 min por série) + descanso, arredondada a 5 min. */
export function estimateMinutes(plan: WorkoutPlan) {
  const seconds = plan.exercises.reduce((n, e) => n + e.sets * (60 + e.restSeconds), 0);
  return Math.max(5, Math.round(seconds / 60 / 5) * 5);
}
