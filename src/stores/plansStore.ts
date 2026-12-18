import { create } from 'zustand';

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

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => Date.now() - n * DAY;

const ex = (id: string, name: string, sets: number, reps: number, weightKg: number, restSeconds = 60): PlanExercise => ({
  id,
  name,
  sets,
  reps,
  weightKg,
  restSeconds,
});

const seed: WorkoutPlan[] = [
  {
    id: 'a',
    letter: 'A',
    name: 'Peito e tríceps',
    weekdays: [1, 4],
    position: 0,
    lastDoneAt: daysAgo(7),
    exercises: [
      ex('supino-reto', 'Supino reto', 4, 10, 60, 90),
      ex('crucifixo-inclinado', 'Crucifixo inclinado', 4, 12, 16),
      ex('triceps-corda', 'Tríceps corda', 4, 12, 25),
      ex('triceps-testa', 'Tríceps testa', 3, 12, 20),
    ],
  },
  {
    id: 'b',
    letter: 'B',
    name: 'Costas e bíceps',
    weekdays: [2, 5],
    position: 1,
    lastDoneAt: daysAgo(3),
    exercises: [
      ex('puxada-frente', 'Puxada frente', 4, 10, 55, 90),
      ex('remada-curvada', 'Remada curvada', 4, 10, 40, 90),
      ex('remada-baixa', 'Remada baixa', 3, 12, 45),
      ex('rosca-direta', 'Rosca direta', 3, 12, 25),
      ex('rosca-martelo', 'Rosca martelo', 3, 12, 12),
    ],
  },
  {
    id: 'c',
    letter: 'C',
    name: 'Pernas',
    weekdays: [3, 6],
    position: 2,
    lastDoneAt: daysAgo(6),
    exercises: [
      ex('agachamento', 'Agachamento livre', 4, 8, 80, 120),
      ex('leg-press', 'Leg press', 4, 10, 180, 90),
      ex('cadeira-extensora', 'Cadeira extensora', 3, 12, 50),
      ex('mesa-flexora', 'Mesa flexora', 3, 12, 40),
      ex('stiff', 'Stiff', 3, 10, 50, 90),
      ex('panturrilha', 'Panturrilha em pé', 4, 15, 60),
    ],
  },
  {
    id: 'd',
    letter: 'D',
    name: 'Ombros e abdômen',
    weekdays: [0],
    position: 3,
    lastDoneAt: daysAgo(5),
    exercises: [
      ex('desenvolvimento', 'Desenvolvimento', 4, 10, 20, 90),
      ex('elevacao-lateral', 'Elevação lateral', 4, 12, 10),
      ex('crucifixo-inverso', 'Crucifixo inverso', 3, 12, 8),
      ex('abdominal-infra', 'Abdominal infra', 3, 15, 0),
      ex('prancha', 'Prancha', 3, 1, 0),
    ],
  },
];

type PlansState = {
  plans: WorkoutPlan[];
  /** Move o exercício de `from` para `to` dentro da ficha. */
  moveExercise: (planId: string, from: number, to: number) => void;
  /** Cria uma ficha vazia com a próxima letra e devolve o id. */
  createPlan: () => string;
};

export const usePlansStore = create<PlansState>((set, get) => ({
  plans: seed,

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
