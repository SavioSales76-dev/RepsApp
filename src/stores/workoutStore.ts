import { create } from 'zustand';

/**
 * Sessão de treino em memória, com os dados do Figma.
 * Provisório: quando o banco entrar (passo 4), as séries passam a ser gravadas em set_logs
 * e este store fica só com o rascunho da série atual.
 */

export type WorkoutExercise = {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weightKg: number;
  restSeconds: number;
  /** Carga da última vez que o exercício foi feito. */
  lastWeightKg: number | null;
  /** Maior carga já registrada antes desta sessão. */
  bestWeightKg: number | null;
};

export type SetLog = {
  exerciseId: string;
  setIndex: number;
  weightKg: number;
  reps: number;
  loggedAt: number;
};

type Draft = { weightKg: number; reps: number };

type WorkoutState = {
  sessionId: string;
  planName: string;
  exercises: WorkoutExercise[];
  logs: SetLog[];
  startedAt: number;
  finishedAt: number | null;
  /** Horário em que o descanso termina (nunca uma contagem regressiva). */
  restEndsAt: number | null;
  draft: Draft;
  adjustWeight: (deltaKg: number) => void;
  adjustReps: (delta: number) => void;
  logSet: () => 'rest' | 'finished';
  skipRest: () => void;
};

const WEIGHT_STEP_KG = 2.5;

const exercises: WorkoutExercise[] = [
  { id: 'supino-reto', name: 'Supino reto', sets: 4, reps: 10, weightKg: 62.5, restSeconds: 90, lastWeightKg: 60, bestWeightKg: 60 },
  { id: 'crucifixo-inclinado', name: 'Crucifixo inclinado', sets: 4, reps: 12, weightKg: 16, restSeconds: 90, lastWeightKg: 16, bestWeightKg: 18 },
  { id: 'triceps-corda', name: 'Tríceps corda', sets: 4, reps: 12, weightKg: 25, restSeconds: 90, lastWeightKg: 25, bestWeightKg: 27.5 },
  { id: 'triceps-testa', name: 'Tríceps testa', sets: 3, reps: 12, weightKg: 20, restSeconds: 90, lastWeightKg: 17.5, bestWeightKg: 22.5 },
];

/** Igual ao Figma: 12 de 15 séries feitas, treino rodando há 32:10. */
function initialState() {
  const now = Date.now();
  const startedAt = now - (32 * 60 + 10) * 1000;
  const logs: SetLog[] = [];
  let t = startedAt;
  for (const ex of exercises.slice(0, 3)) {
    for (let i = 0; i < ex.sets; i++) {
      t += 2.5 * 60 * 1000;
      logs.push({ exerciseId: ex.id, setIndex: i, weightKg: ex.weightKg, reps: ex.reps, loggedAt: t });
    }
  }
  const current = exercises[3];
  return {
    sessionId: '1',
    planName: 'Peito e tríceps',
    exercises,
    logs,
    startedAt,
    finishedAt: null,
    restEndsAt: null,
    draft: { weightKg: current.weightKg, reps: current.reps },
  };
}

export type Position = { exerciseIndex: number; setIndex: number } | null;

/** Primeira série ainda não feita, na ordem da ficha. `null` quando tudo foi feito. */
export function currentPosition(exs: WorkoutExercise[], logs: SetLog[]): Position {
  for (let i = 0; i < exs.length; i++) {
    const done = logs.filter((l) => l.exerciseId === exs[i].id).length;
    if (done < exs[i].sets) return { exerciseIndex: i, setIndex: done };
  }
  return null;
}

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
  ...initialState(),

  adjustWeight: (delta) =>
    set((s) => ({ draft: { ...s.draft, weightKg: Math.max(0, s.draft.weightKg + delta * WEIGHT_STEP_KG) } })),

  adjustReps: (delta) => set((s) => ({ draft: { ...s.draft, reps: Math.max(1, s.draft.reps + delta) } })),

  logSet: () => {
    const { exercises: exs, logs, draft } = get();
    const pos = currentPosition(exs, logs);
    if (!pos) return 'finished';
    const exercise = exs[pos.exerciseIndex];
    const now = Date.now();
    const nextLogs = [
      ...logs,
      { exerciseId: exercise.id, setIndex: pos.setIndex, weightKg: draft.weightKg, reps: draft.reps, loggedAt: now },
    ];
    const next = currentPosition(exs, nextLogs);
    if (!next) {
      set({ logs: nextLogs, finishedAt: now, restEndsAt: null });
      return 'finished';
    }
    const nextExercise = exs[next.exerciseIndex];
    set({
      logs: nextLogs,
      restEndsAt: now + exercise.restSeconds * 1000,
      // Mesma série seguinte do exercício: mantém o que foi usado. Exercício novo: valores da ficha.
      draft:
        next.exerciseIndex === pos.exerciseIndex ? draft : { weightKg: nextExercise.weightKg, reps: nextExercise.reps },
    });
    return 'rest';
  },

  skipRest: () => set({ restEndsAt: null }),
}));

/** Totais derivados da sessão (não são guardados). */
export function sessionSummary(state: Pick<WorkoutState, 'exercises' | 'logs' | 'startedAt' | 'finishedAt'>) {
  const total = state.exercises.reduce((n, e) => n + e.sets, 0);
  const volumeKg = state.logs.reduce((n, l) => n + l.weightKg * l.reps, 0);
  const durationMs = (state.finishedAt ?? Date.now()) - state.startedAt;

  let record: { exercise: string; weightKg: number; deltaKg: number } | null = null;
  for (const ex of state.exercises) {
    const max = Math.max(0, ...state.logs.filter((l) => l.exerciseId === ex.id).map((l) => l.weightKg));
    if (ex.bestWeightKg != null && max > ex.bestWeightKg) {
      const delta = max - ex.bestWeightKg;
      if (!record || delta > record.deltaKg) record = { exercise: ex.name, weightKg: max, deltaKg: delta };
    }
  }

  return {
    done: state.logs.length,
    total,
    volumeKg,
    durationMs,
    exercisesDone: new Set(state.logs.map((l) => l.exerciseId)).size,
    record,
  };
}
