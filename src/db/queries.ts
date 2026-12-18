import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lt, max, ne } from 'drizzle-orm';

import { db } from './client';
import {
  exercises,
  frequentMeals,
  meals,
  planExercises,
  setLogs,
  settings,
  workoutPlans,
  workoutSessions,
} from './schema';
import { useDbQuery } from './useDbQuery';

/**
 * Leituras do banco e os modelos que as telas usam. Tudo que é derivado (progresso, volume,
 * recordes, "última vez") é calculado aqui, nunca guardado.
 */

// ── Modelos ──────────────────────────────────────────────────────────────

export type Settings = typeof settings.$inferSelect;

export type PlanExercise = {
  /** id em plan_exercises. */
  id: number;
  /** id no catálogo (exercises). */
  exerciseId: number;
  name: string;
  sets: number;
  reps: number;
  weightKg: number;
  restSeconds: number;
};

export type WorkoutPlan = {
  id: number;
  letter: string;
  name: string;
  /** Dias sugeridos (0 = domingo). Opcional: o treino do dia segue o rodízio. */
  weekdays: number[];
  position: number;
  /** Última sessão concluída desta ficha. */
  lastDoneAt: number | null;
  exercises: PlanExercise[];
};

export type WorkoutExercise = PlanExercise & {
  /** Carga da última vez que o exercício foi feito (em outra sessão). */
  lastWeightKg: number | null;
  /** Maior carga registrada antes desta sessão. */
  bestWeightKg: number | null;
};

export type SetLog = {
  id: number;
  planExerciseId: number;
  exerciseId: number;
  setIndex: number;
  weightKg: number;
  reps: number;
  loggedAt: number;
};

export type WorkoutSession = {
  id: number;
  planId: number;
  planName: string;
  exercises: WorkoutExercise[];
  logs: SetLog[];
  startedAt: number;
  finishedAt: number | null;
  restEndsAt: number | null;
};

export type Meal = {
  id: number;
  name: string;
  eatenAt: number;
  kcal: number;
  proteinG: number;
};

export type FrequentMeal = {
  id: number;
  name: string;
  kcal: number;
  proteinG: number;
  useCount: number;
};

// ── Configurações ────────────────────────────────────────────────────────

export function readSettings(): Settings {
  const row = db.select().from(settings).where(eq(settings.id, 1)).get();
  if (!row) throw new Error('Configurações não encontradas');
  return row;
}

export function useSettings() {
  return useDbQuery(readSettings, ['settings']);
}

// ── Fichas ───────────────────────────────────────────────────────────────

function parseWeekdays(value: string | null) {
  return value ? value.split(',').map(Number) : [];
}

export function readPlans(): WorkoutPlan[] {
  const plans = db
    .select()
    .from(workoutPlans)
    .where(isNull(workoutPlans.archivedAt))
    .orderBy(asc(workoutPlans.position))
    .all();
  if (plans.length === 0) return [];

  const rows = db
    .select({
      id: planExercises.id,
      planId: planExercises.planId,
      exerciseId: planExercises.exerciseId,
      name: exercises.name,
      sets: planExercises.sets,
      reps: planExercises.reps,
      weightKg: planExercises.weightKg,
      restSeconds: planExercises.restSeconds,
    })
    .from(planExercises)
    .innerJoin(exercises, eq(exercises.id, planExercises.exerciseId))
    .where(isNull(planExercises.archivedAt))
    .orderBy(asc(planExercises.position))
    .all();

  const lastDone = db
    .select({ planId: workoutSessions.planId, at: max(workoutSessions.finishedAt) })
    .from(workoutSessions)
    .where(isNotNull(workoutSessions.finishedAt))
    .groupBy(workoutSessions.planId)
    .all();
  const lastDoneBy = new Map(lastDone.map((r) => [r.planId, r.at]));

  return plans.map((p) => ({
    id: p.id,
    letter: p.letter,
    name: p.name,
    weekdays: parseWeekdays(p.weekdays),
    position: p.position,
    lastDoneAt: lastDoneBy.get(p.id) ?? null,
    exercises: rows.filter((r) => r.planId === p.id).map(({ planId: _planId, ...e }) => e),
  }));
}

export function usePlans() {
  return useDbQuery(readPlans, ['workout_plans', 'plan_exercises', 'exercises', 'workout_sessions']);
}

/** Fichas na ordem do rodízio, começando pela que vem depois de `planId`. */
export function rotationAfter(plans: WorkoutPlan[], planId: number | null) {
  const i = plans.findIndex((p) => p.id === planId);
  return [...plans.slice(i + 1), ...plans.slice(0, Math.max(0, i))];
}

/** Próximo treino do rodízio: a ficha seguinte à da última sessão concluída. */
export function nextPlan(plans: WorkoutPlan[]) {
  const last = db
    .select({ planId: workoutSessions.planId })
    .from(workoutSessions)
    .where(isNotNull(workoutSessions.finishedAt))
    .orderBy(desc(workoutSessions.finishedAt))
    .limit(1)
    .get();
  if (!last) return plans[0] ?? null;
  return rotationAfter(plans, last.planId)[0] ?? plans.find((p) => p.id === last.planId) ?? null;
}

/** Estimativa de duração: execução (~1 min por série) + descanso, arredondada a 5 min. */
export function estimateMinutes(plan: WorkoutPlan) {
  const seconds = plan.exercises.reduce((n, e) => n + e.sets * (60 + e.restSeconds), 0);
  return Math.max(5, Math.round(seconds / 60 / 5) * 5);
}

// ── Sessões ──────────────────────────────────────────────────────────────

export function readSession(sessionId: number): WorkoutSession | null {
  const s = db.select().from(workoutSessions).where(eq(workoutSessions.id, sessionId)).get();
  if (!s) return null;
  const plan = db.select().from(workoutPlans).where(eq(workoutPlans.id, s.planId)).get();
  const model = readPlans().find((p) => p.id === s.planId);

  const logs = db
    .select({
      id: setLogs.id,
      planExerciseId: setLogs.planExerciseId,
      exerciseId: setLogs.exerciseId,
      setIndex: setLogs.setIndex,
      weightKg: setLogs.weightKg,
      reps: setLogs.reps,
      loggedAt: setLogs.loggedAt,
    })
    .from(setLogs)
    .where(and(eq(setLogs.sessionId, s.id), isNull(setLogs.deletedAt)))
    .orderBy(asc(setLogs.loggedAt))
    .all();

  const planExs = model?.exercises ?? [];
  const history = historyFor(
    planExs.map((e) => e.exerciseId),
    s.id,
    s.startedAt,
  );

  return {
    id: s.id,
    planId: s.planId,
    planName: plan?.name ?? 'Treino',
    exercises: planExs.map((e) => ({
      ...e,
      lastWeightKg: history.get(e.exerciseId)?.last ?? null,
      bestWeightKg: history.get(e.exerciseId)?.best ?? null,
    })),
    logs,
    startedAt: s.startedAt,
    finishedAt: s.finishedAt,
    restEndsAt: s.restEndsAt,
  };
}

/** "Última vez" e maior carga de cada exercício do catálogo, em sessões anteriores a esta. */
function historyFor(exerciseIds: number[], sessionId: number, before: number) {
  const result = new Map<number, { last: number; best: number }>();
  if (exerciseIds.length === 0) return result;
  const rows = db
    .select({ exerciseId: setLogs.exerciseId, sessionId: setLogs.sessionId, weightKg: setLogs.weightKg })
    .from(setLogs)
    .innerJoin(workoutSessions, eq(workoutSessions.id, setLogs.sessionId))
    .where(
      and(
        inArray(setLogs.exerciseId, exerciseIds),
        isNull(setLogs.deletedAt),
        ne(setLogs.sessionId, sessionId),
        lt(workoutSessions.startedAt, before),
      ),
    )
    .orderBy(desc(workoutSessions.startedAt))
    .all();

  // Linhas da sessão mais recente primeiro: a "última vez" é a maior carga dela.
  const lastSession = new Map<number, number>();
  for (const r of rows) {
    const current = result.get(r.exerciseId);
    if (!lastSession.has(r.exerciseId)) lastSession.set(r.exerciseId, r.sessionId);
    const inLast = lastSession.get(r.exerciseId) === r.sessionId;
    result.set(r.exerciseId, {
      last: inLast ? Math.max(current?.last ?? 0, r.weightKg) : (current?.last ?? 0),
      best: Math.max(current?.best ?? 0, r.weightKg),
    });
  }
  return result;
}

const SESSION_TABLES = ['workout_sessions', 'set_logs', 'workout_plans', 'plan_exercises', 'exercises'] as const;

export function useSession(sessionId: number) {
  return useDbQuery(() => readSession(sessionId), [...SESSION_TABLES], [sessionId]);
}

/** Sessão em andamento (só uma por vez). */
export function readActiveSessionId() {
  return (
    db
      .select({ id: workoutSessions.id })
      .from(workoutSessions)
      .where(isNull(workoutSessions.finishedAt))
      .orderBy(desc(workoutSessions.startedAt))
      .limit(1)
      .get()?.id ?? null
  );
}

export function useActiveSession() {
  return useDbQuery(() => {
    const id = readActiveSessionId();
    return id == null ? null : readSession(id);
  }, [...SESSION_TABLES]);
}

/** Treino de hoje: o em andamento; senão o concluído hoje; senão nenhum. */
export function readTodaySession(now: number) {
  const activeId = readActiveSessionId();
  if (activeId != null) return readSession(activeId);
  // Concluído hoje, só de ficha que ainda existe.
  const finishedToday = db
    .select({ id: workoutSessions.id })
    .from(workoutSessions)
    .innerJoin(workoutPlans, eq(workoutPlans.id, workoutSessions.planId))
    .where(and(gte(workoutSessions.finishedAt, startOfDay(now)), isNull(workoutPlans.archivedAt)))
    .orderBy(desc(workoutSessions.finishedAt))
    .limit(1)
    .get();
  return finishedToday ? readSession(finishedToday.id) : null;
}

export function useTodaySession(now: number) {
  const day = startOfDay(now);
  return useDbQuery(() => readTodaySession(now), [...SESSION_TABLES], [day]);
}

export type Position = { exerciseIndex: number; setIndex: number } | null;

/** Primeira série ainda não feita, na ordem da ficha. `null` quando tudo foi feito. */
export function currentPosition(exs: WorkoutExercise[], logs: SetLog[]): Position {
  for (let i = 0; i < exs.length; i++) {
    const done = logs.filter((l) => l.planExerciseId === exs[i].id).length;
    if (done < exs[i].sets) return { exerciseIndex: i, setIndex: done };
  }
  return null;
}

/** Totais derivados da sessão. */
export function sessionSummary(s: WorkoutSession) {
  const total = s.exercises.reduce((n, e) => n + e.sets, 0);
  const volumeKg = s.logs.reduce((n, l) => n + l.weightKg * l.reps, 0);
  const durationMs = (s.finishedAt ?? Date.now()) - s.startedAt;

  let record: { exercise: string; weightKg: number; deltaKg: number } | null = null;
  for (const ex of s.exercises) {
    const top = Math.max(0, ...s.logs.filter((l) => l.planExerciseId === ex.id).map((l) => l.weightKg));
    if (ex.bestWeightKg != null && top > ex.bestWeightKg) {
      const delta = top - ex.bestWeightKg;
      if (!record || delta > record.deltaKg) record = { exercise: ex.name, weightKg: top, deltaKg: delta };
    }
  }

  return {
    done: s.logs.length,
    total,
    volumeKg,
    durationMs,
    exercisesDone: new Set(s.logs.map((l) => l.planExerciseId)).size,
    record,
  };
}

// ── Histórico (Evolução) ─────────────────────────────────────────────────

export type HistoryLog = { exerciseId: number; name: string; weightKg: number; reps: number; loggedAt: number };

/** Todas as séries registradas, da mais antiga para a mais nova. */
export function readAllLogs(): HistoryLog[] {
  return db
    .select({
      exerciseId: setLogs.exerciseId,
      name: exercises.name,
      weightKg: setLogs.weightKg,
      reps: setLogs.reps,
      loggedAt: setLogs.loggedAt,
    })
    .from(setLogs)
    .innerJoin(exercises, eq(exercises.id, setLogs.exerciseId))
    .where(isNull(setLogs.deletedAt))
    .orderBy(asc(setLogs.loggedAt))
    .all();
}

export function useAllLogs() {
  return useDbQuery(readAllLogs, ['set_logs', 'exercises']);
}

// ── Refeições ────────────────────────────────────────────────────────────

const DAY = 86_400_000;

export function startOfDay(t: number | Date) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Refeições de `from` (incluso) até `to` (excluso), por horário. */
export function readMeals(from: number, to: number): Meal[] {
  return db
    .select({ id: meals.id, name: meals.name, eatenAt: meals.eatenAt, kcal: meals.kcal, proteinG: meals.proteinG })
    .from(meals)
    .where(and(isNull(meals.deletedAt), gte(meals.eatenAt, from), lt(meals.eatenAt, to)))
    .orderBy(asc(meals.eatenAt))
    .all();
}

export function useMealsOfDay(day: number | Date) {
  const from = startOfDay(day);
  return useDbQuery(() => readMeals(from, from + DAY), ['meals'], [from]);
}

/** Refeições a partir de `from`. */
export function useMealsSince(from: number) {
  return useDbQuery(() => readMeals(from, Number.MAX_SAFE_INTEGER), ['meals'], [from]);
}

/** Uma refeição pelo id (para editar). */
export function readMeal(id: number): Meal | null {
  return (
    db
      .select({ id: meals.id, name: meals.name, eatenAt: meals.eatenAt, kcal: meals.kcal, proteinG: meals.proteinG })
      .from(meals)
      .where(and(eq(meals.id, id), isNull(meals.deletedAt)))
      .get() ?? null
  );
}

// ── Catálogo de exercícios ──────────────────────────────────────────────

/** Exercícios do catálogo, em ordem alfabética. */
export function readCatalog(): { id: number; name: string }[] {
  return db
    .select({ id: exercises.id, name: exercises.name })
    .from(exercises)
    .where(isNull(exercises.archivedAt))
    .orderBy(asc(exercises.name))
    .all();
}

export function useCatalog() {
  return useDbQuery(readCatalog, ['exercises']);
}

export function readFrequent(): FrequentMeal[] {
  return db
    .select({
      id: frequentMeals.id,
      name: frequentMeals.name,
      kcal: frequentMeals.kcal,
      proteinG: frequentMeals.proteinG,
      useCount: frequentMeals.useCount,
    })
    .from(frequentMeals)
    .where(isNull(frequentMeals.archivedAt))
    .orderBy(desc(frequentMeals.useCount), asc(frequentMeals.id))
    .all();
}

export function useFrequentMeals() {
  return useDbQuery(readFrequent, ['frequent_meals']);
}

/** Totais derivados das refeições. */
export function dayTotals(list: Meal[]) {
  return list.reduce((t, m) => ({ kcal: t.kcal + m.kcal, proteinG: t.proteinG + m.proteinG }), {
    kcal: 0,
    proteinG: 0,
  });
}

export function isSameDay(a: Date | number, b: Date | number) {
  return startOfDay(a) === startOfDay(b);
}
