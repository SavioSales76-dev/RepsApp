import type { PlanExercise, WorkoutPlan } from '@/stores/plansStore';

/**
 * Dados de exemplo em um só lugar: fichas do Figma e um histórico de treinos gerado a partir delas.
 * Fichas, "última vez", recordes e Evolução leem daqui, então os números batem entre telas.
 * Sai quando o banco entrar (passo 4): o histórico vira workout_sessions + set_logs.
 */

const ex = (id: string, name: string, sets: number, reps: number, weightKg: number, restSeconds = 60): PlanExercise => ({
  id,
  name,
  sets,
  reps,
  weightKg,
  restSeconds,
});

export const seedPlans: WorkoutPlan[] = [
  {
    id: 'a',
    letter: 'A',
    name: 'Peito e tríceps',
    weekdays: [1, 4],
    position: 0,
    lastDoneAt: null,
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
    lastDoneAt: null,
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
    lastDoneAt: null,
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
    lastDoneAt: null,
    exercises: [
      ex('desenvolvimento', 'Desenvolvimento', 4, 10, 20, 90),
      ex('elevacao-lateral', 'Elevação lateral', 4, 12, 10),
      ex('crucifixo-inverso', 'Crucifixo inverso', 3, 12, 8),
      ex('abdominal-infra', 'Abdominal infra', 3, 15, 0),
      ex('prancha', 'Prancha', 3, 1, 0),
    ],
  },
];

export type PastSession = {
  id: string;
  planId: string;
  finishedAt: number;
  volumeKg: number;
  /** Maior carga de cada exercício na sessão. */
  tops: Record<string, number>;
};

const DAY = 24 * 60 * 60 * 1000;
/** Cobre os 3 meses da Evolução e o período anterior, para a comparação. */
const HISTORY_DAYS = 200;
/** Treina de segunda a sexta (5× por semana). */
const TRAINING_WEEKDAYS = new Set([1, 2, 3, 4, 5]);

/** Carga `k` sessões atrás: sobe 2,5 kg a cada 4 sessões até a carga atual da ficha. */
function weightAt(e: PlanExercise, k: number) {
  if (e.weightKg <= 0) return 0;
  return Math.max(2.5, e.weightKg - 2.5 * Math.floor(k / 4));
}

/**
 * Histórico do mais recente (ontem) para o mais antigo. O rodízio anda para trás a partir da
 * ficha anterior à de hoje (A), então ontem foi a D, anteontem a C e assim por diante.
 */
function buildHistory(): PastSession[] {
  const sorted = [...seedPlans].sort((a, b) => a.position - b.position);
  const sessions: PastSession[] = [];
  const countByPlan: Record<string, number> = {};
  let planIndex = sorted.length - 1;
  const today = new Date();
  today.setHours(19, 0, 0, 0);

  for (let d = 1; d <= HISTORY_DAYS; d++) {
    const day = new Date(today.getTime() - d * DAY);
    if (!TRAINING_WEEKDAYS.has(day.getDay())) continue;
    const plan = sorted[planIndex];
    planIndex = (planIndex - 1 + sorted.length) % sorted.length;
    const k = (countByPlan[plan.id] = (countByPlan[plan.id] ?? 0) + 1);
    const tops: Record<string, number> = {};
    let volumeKg = 0;
    for (const e of plan.exercises) {
      const w = weightAt(e, k);
      tops[e.id] = w;
      volumeKg += w * e.sets * e.reps;
    }
    sessions.push({ id: `h${d}`, planId: plan.id, finishedAt: day.getTime(), volumeKg, tops });
  }
  return sessions;
}

export const pastSessions = buildHistory();

export function lastSessionAt(planId: string) {
  return pastSessions.find((s) => s.planId === planId)?.finishedAt ?? null;
}

/** Carga da última vez e maior carga antes de hoje, por exercício do catálogo. */
export function lastAndBest(exerciseId: string) {
  let last: number | null = null;
  let best: number | null = null;
  for (const s of pastSessions) {
    const w = s.tops[exerciseId];
    if (w == null || w <= 0) continue;
    if (last == null) last = w;
    if (best == null || w > best) best = w;
  }
  return { last, best };
}

export type RecordEntry = { exerciseId: string; name: string; weightKg: number; deltaKg: number; at: number };

/**
 * Recordes: maior carga de cada exercício, com a data em que foi batida e quanto subiu
 * em relação ao recorde anterior. `extra` são sessões de hoje (o treino em andamento).
 */
export function records(extra: { exerciseId: string; weightKg: number; at: number }[] = []): RecordEntry[] {
  const names = new Map(seedPlans.flatMap((p) => p.exercises.map((e) => [e.id, e.name] as const)));
  const events = [
    ...pastSessions.flatMap((s) => Object.entries(s.tops).map(([exerciseId, weightKg]) => ({ exerciseId, weightKg, at: s.finishedAt }))),
    ...extra,
  ].sort((a, b) => a.at - b.at);

  const best = new Map<string, RecordEntry>();
  for (const ev of events) {
    if (ev.weightKg <= 0) continue;
    const current = best.get(ev.exerciseId);
    if (!current || ev.weightKg > current.weightKg) {
      best.set(ev.exerciseId, {
        exerciseId: ev.exerciseId,
        name: names.get(ev.exerciseId) ?? ev.exerciseId,
        weightKg: ev.weightKg,
        deltaKg: current ? ev.weightKg - current.weightKg : 0,
        at: ev.at,
      });
    }
  }
  return [...best.values()].sort((a, b) => b.at - a.at);
}
