import { create } from 'zustand';

import type { Position, WorkoutSession } from '@/db/queries';

/**
 * Só estado efêmero do treino: o rascunho de carga e reps da série atual, antes de registrar.
 * Séries, sessão e descanso ficam no banco.
 */

type Draft = { key: string; weightKg: number; reps: number };

const WEIGHT_STEP_KG = 2.5;

const useDraftStore = create<{ draft: Draft | null; setDraft: (d: Draft) => void }>((set) => ({
  draft: null,
  setDraft: (draft) => set({ draft }),
}));

/**
 * Rascunho da série em `pos`. Começa com o que foi usado na série anterior do mesmo exercício
 * nesta sessão; no primeiro set, com a carga e as reps da ficha.
 */
export function useDraft(session: WorkoutSession | null, pos: Position) {
  const stored = useDraftStore((s) => s.draft);
  const setDraft = useDraftStore((s) => s.setDraft);

  const exercise = session && pos ? session.exercises[pos.exerciseIndex] : null;
  const key = session && exercise && pos ? `${session.id}:${exercise.id}:${pos.setIndex}` : '';
  const previous = exercise
    ? session!.logs.filter((l) => l.planExerciseId === exercise.id).sort((a, b) => b.setIndex - a.setIndex)[0]
    : undefined;
  const fallback = {
    weightKg: previous?.weightKg ?? exercise?.weightKg ?? 0,
    reps: previous?.reps ?? exercise?.reps ?? 1,
  };
  const current = stored?.key === key ? stored : { key, ...fallback };

  return {
    weightKg: current.weightKg,
    reps: current.reps,
    /** `stepKg`: passo na unidade de exibição (2,5 kg ou 5 lb convertidos para kg). */
    adjustWeight: (direction: number, stepKg = WEIGHT_STEP_KG) =>
      setDraft({ ...current, weightKg: Math.max(0, current.weightKg + direction * stepKg) }),
    adjustReps: (delta: number) => setDraft({ ...current, reps: Math.max(1, current.reps + delta) }),
  };
}
