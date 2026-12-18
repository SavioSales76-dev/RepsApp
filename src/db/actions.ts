import { and, eq, isNotNull, isNull, ne, sql } from 'drizzle-orm';

import { db } from './client';
import { currentPosition, readActiveSessionId, readPlans, readSession, type Settings } from './queries';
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

/**
 * Escritas no banco. Síncronas e curtas (o banco é local e pequeno); as telas atualizam sozinhas
 * pelo listener de mudanças (useDbQuery).
 */

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// ── Configurações ────────────────────────────────────────────────────────

export function updateSettings(patch: Partial<Omit<Settings, 'id' | 'createdAt'>>) {
  db.update(settings).set(patch).where(eq(settings.id, 1)).run();
}

// ── Fichas ───────────────────────────────────────────────────────────────

/** Primeira letra que nenhuma ficha ativa usa. */
export function freeLetter() {
  const used = new Set(readPlans().map((p) => p.letter));
  return [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find((l) => !used.has(l)) ?? 'A';
}

/** Cria a ficha (sem exercícios) no fim do rodízio e devolve o id. */
export function createPlan(input: { name: string; letter: string; weekdays: number[] }) {
  const plans = readPlans();
  const position = plans.length === 0 ? 0 : Math.max(...plans.map((p) => p.position)) + 1;
  const row = db
    .insert(workoutPlans)
    .values({ letter: freeLetter(), name: input.name, position, createdAt: Date.now() })
    .returning({ id: workoutPlans.id })
    .get();
  // A letra escolhida pode ser de outra ficha: updatePlan faz a troca.
  updatePlan(row.id, input);
  return row.id;
}

/**
 * Edita nome, letra e dias da ficha. Se a letra já é de outra ficha ativa, as duas trocam.
 */
export function updatePlan(planId: number, patch: { name: string; letter: string; weekdays: number[] }) {
  db.transaction((tx) => {
    const current = tx.select().from(workoutPlans).where(eq(workoutPlans.id, planId)).get();
    if (!current) return;
    if (patch.letter !== current.letter) {
      tx.update(workoutPlans)
        .set({ letter: current.letter })
        .where(and(eq(workoutPlans.letter, patch.letter), ne(workoutPlans.id, planId), isNull(workoutPlans.archivedAt)))
        .run();
    }
    tx.update(workoutPlans)
      .set({
        name: patch.name,
        letter: patch.letter,
        weekdays: patch.weekdays.length > 0 ? [...patch.weekdays].sort().join(',') : null,
      })
      .where(eq(workoutPlans.id, planId))
      .run();
  });
}

/**
 * Encerra um treino em andamento: com séries feitas, conclui (fica no histórico);
 * sem nenhuma, descarta.
 */
function endSession(tx: Tx, sessionId: number, now: number) {
  const logged = tx
    .select({ id: setLogs.id })
    .from(setLogs)
    .where(and(eq(setLogs.sessionId, sessionId), isNull(setLogs.deletedAt)))
    .limit(1)
    .get();
  if (logged) {
    tx.update(workoutSessions).set({ finishedAt: now, restEndsAt: null }).where(eq(workoutSessions.id, sessionId)).run();
  } else {
    tx.delete(setLogs).where(eq(setLogs.sessionId, sessionId)).run();
    tx.delete(workoutSessions).where(eq(workoutSessions.id, sessionId)).run();
  }
}

/**
 * Apaga a ficha (exclusão lógica: o histórico continua e dá para desfazer). O treino em
 * andamento dela é encerrado, para não ficar "Continuar treino" de uma ficha que não existe.
 */
export function archivePlan(planId: number) {
  const now = Date.now();
  db.transaction((tx) => {
    tx.update(workoutPlans).set({ archivedAt: now }).where(eq(workoutPlans.id, planId)).run();
    const open = tx
      .select({ id: workoutSessions.id })
      .from(workoutSessions)
      .where(and(eq(workoutSessions.planId, planId), isNull(workoutSessions.finishedAt)))
      .all();
    for (const s of open) endSession(tx, s.id, now);
  });
}

/** Na abertura do app: encerra treinos em andamento de fichas já apagadas. */
export function closeOrphanSessions() {
  const now = Date.now();
  db.transaction((tx) => {
    const orphans = tx
      .select({ id: workoutSessions.id })
      .from(workoutSessions)
      .innerJoin(workoutPlans, eq(workoutPlans.id, workoutSessions.planId))
      .where(and(isNull(workoutSessions.finishedAt), isNotNull(workoutPlans.archivedAt)))
      .all();
    for (const s of orphans) endSession(tx, s.id, now);
  });
}

export function restorePlan(planId: number) {
  db.update(workoutPlans).set({ archivedAt: null }).where(eq(workoutPlans.id, planId)).run();
}

// ── Exercícios da ficha ──────────────────────────────────────────────────

export type ExerciseInput = { name: string; sets: number; reps: number; weightKg: number; restSeconds: number };

/** Exercício do catálogo com esse nome (sem diferenciar maiúsculas); cria se não houver. */
function catalogId(tx: Tx, name: string) {
  const existing = tx
    .select({ id: exercises.id })
    .from(exercises)
    .where(and(sql`lower(${exercises.name}) = lower(${name})`, isNull(exercises.archivedAt)))
    .get();
  return (
    existing?.id ??
    tx.insert(exercises).values({ name, createdAt: Date.now() }).returning({ id: exercises.id }).get().id
  );
}

/** Adiciona o exercício no fim da ficha. */
export function addPlanExercise(planId: number, input: ExerciseInput) {
  db.transaction((tx) => {
    const last = tx
      .select({ position: sql<number>`max(${planExercises.position})` })
      .from(planExercises)
      .where(and(eq(planExercises.planId, planId), isNull(planExercises.archivedAt)))
      .get();
    tx.insert(planExercises)
      .values({
        planId,
        exerciseId: catalogId(tx, input.name),
        position: (last?.position ?? -1) + 1,
        sets: input.sets,
        reps: input.reps,
        weightKg: input.weightKg,
        restSeconds: input.restSeconds,
      })
      .run();
  });
}

/**
 * Edita o exercício da ficha. Trocar o nome liga a outro exercício do catálogo (ou cria um):
 * o histórico do nome antigo fica com ele.
 */
export function updatePlanExercise(id: number, input: ExerciseInput) {
  db.transaction((tx) => {
    tx.update(planExercises)
      .set({
        exerciseId: catalogId(tx, input.name),
        sets: input.sets,
        reps: input.reps,
        weightKg: input.weightKg,
        restSeconds: input.restSeconds,
      })
      .where(eq(planExercises.id, id))
      .run();
  });
}

export function archivePlanExercise(id: number) {
  db.update(planExercises).set({ archivedAt: Date.now() }).where(eq(planExercises.id, id)).run();
}

export function restorePlanExercise(id: number) {
  db.update(planExercises).set({ archivedAt: null }).where(eq(planExercises.id, id)).run();
}

/** Move o exercício de `from` para `to` dentro da ficha e regrava as posições. */
export function moveExercise(planId: number, from: number, to: number) {
  if (from === to) return;
  const plan = readPlans().find((p) => p.id === planId);
  if (!plan) return;
  const ids = plan.exercises.map((e) => e.id);
  const [moved] = ids.splice(from, 1);
  ids.splice(to, 0, moved);
  db.transaction((tx) => {
    ids.forEach((id, position) => tx.update(planExercises).set({ position }).where(eq(planExercises.id, id)).run());
  });
}

// ── Treino ───────────────────────────────────────────────────────────────

/**
 * Começa uma sessão da ficha. Se houver outra em andamento, ela é encerrada com as séries
 * feitas (ou descartada, se nenhuma série foi registrada). Devolve o id da nova sessão.
 */
export function startSession(planId: number) {
  const now = Date.now();
  return db.transaction((tx) => {
    const activeId = readActiveSessionId();
    if (activeId != null) endSession(tx, activeId, now);
    return tx.insert(workoutSessions).values({ planId, startedAt: now }).returning({ id: workoutSessions.id }).get().id;
  });
}

/**
 * Registra a série atual. Com séries restantes, começa o descanso (guardando o horário de
 * término); na última, conclui a sessão.
 */
export function logSet(
  sessionId: number,
  weightKg: number,
  reps: number,
): { status: 'rest' | 'finished'; logId: number | null } {
  const session = readSession(sessionId);
  if (!session || session.finishedAt != null) return { status: 'finished', logId: null };
  const pos = currentPosition(session.exercises, session.logs);
  if (!pos) return { status: 'finished', logId: null };
  const exercise = session.exercises[pos.exerciseIndex];
  const now = Date.now();

  const nextLogs = [
    ...session.logs,
    {
      id: -1,
      planExerciseId: exercise.id,
      exerciseId: exercise.exerciseId,
      setIndex: pos.setIndex,
      weightKg,
      reps,
      loggedAt: now,
    },
  ];
  const finished = currentPosition(session.exercises, nextLogs) == null;

  const logId = db.transaction((tx) => {
    const id = tx
      .insert(setLogs)
      .values({
        sessionId,
        exerciseId: exercise.exerciseId,
        planExerciseId: exercise.id,
        setIndex: pos.setIndex,
        weightKg,
        reps,
        loggedAt: now,
      })
      .returning({ id: setLogs.id })
      .get().id;
    tx.update(workoutSessions)
      .set(finished ? { finishedAt: now, restEndsAt: null } : { restEndsAt: now + exercise.restSeconds * 1000 })
      .where(eq(workoutSessions.id, sessionId))
      .run();
    return id;
  });
  return { status: finished ? 'finished' : 'rest', logId };
}

/** Desfaz uma série registrada: ela volta a ser a série atual e o descanso some. */
export function undoSet(sessionId: number, logId: number) {
  db.transaction((tx) => {
    tx.update(setLogs).set({ deletedAt: Date.now() }).where(eq(setLogs.id, logId)).run();
    tx.update(workoutSessions)
      .set({ restEndsAt: null, finishedAt: null })
      .where(eq(workoutSessions.id, sessionId))
      .run();
  });
}

export function skipRest(sessionId: number) {
  db.update(workoutSessions).set({ restEndsAt: null }).where(eq(workoutSessions.id, sessionId)).run();
}

// ── Refeições ────────────────────────────────────────────────────────────

/** Registra uma frequente com 1 toque no dia escolhido, no horário atual. */
export function addFrequentMeal(frequentId: number, day: Date) {
  const f = db.select().from(frequentMeals).where(eq(frequentMeals.id, frequentId)).get();
  if (!f) return;
  const now = new Date();
  const eatenAt = new Date(day);
  eatenAt.setHours(now.getHours(), now.getMinutes(), 0, 0);
  db.transaction((tx) => {
    tx.insert(meals)
      .values({ name: f.name, eatenAt: eatenAt.getTime(), kcal: f.kcal, proteinG: f.proteinG, frequentMealId: f.id })
      .run();
    tx.update(frequentMeals)
      .set({ useCount: sql`${frequentMeals.useCount} + 1` })
      .where(eq(frequentMeals.id, f.id))
      .run();
  });
}

/**
 * Salva a refeição da folha "Nova refeição". `frequentId`: veio de uma frequente (conta o uso).
 * `saveAsFrequent`: cria a frequente, se ainda não houver uma com o mesmo nome.
 */
export function saveMeal(input: {
  name: string;
  eatenAt: number;
  kcal: number;
  proteinG: number;
  frequentId?: number;
  saveAsFrequent?: boolean;
}) {
  const { name, eatenAt, kcal, proteinG, saveAsFrequent } = input;
  db.transaction((tx) => {
    let frequentId = input.frequentId ?? null;
    if (frequentId == null && saveAsFrequent) {
      const existing = tx
        .select({ id: frequentMeals.id })
        .from(frequentMeals)
        .where(and(sql`lower(${frequentMeals.name}) = lower(${name})`, isNull(frequentMeals.archivedAt)))
        .get();
      frequentId =
        existing?.id ??
        tx.insert(frequentMeals).values({ name, kcal, proteinG, useCount: 0 }).returning({ id: frequentMeals.id }).get()
          .id;
    }
    tx.insert(meals).values({ name, eatenAt, kcal, proteinG, frequentMealId: frequentId }).run();
    if (frequentId != null) {
      tx.update(frequentMeals)
        .set({ useCount: sql`${frequentMeals.useCount} + 1` })
        .where(eq(frequentMeals.id, frequentId))
        .run();
    }
  });
}

/** Edita uma refeição já registrada. */
export function updateMeal(id: number, input: { name: string; eatenAt: number; kcal: number; proteinG: number }) {
  db.update(meals).set(input).where(eq(meals.id, id)).run();
}

/** Apaga a refeição (exclusão lógica, para o "Desfazer"). */
export function deleteMeal(id: number) {
  db.update(meals).set({ deletedAt: Date.now() }).where(eq(meals.id, id)).run();
}

export function restoreMeal(id: number) {
  db.update(meals).set({ deletedAt: null }).where(eq(meals.id, id)).run();
}
