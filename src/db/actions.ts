import { and, eq, isNull, sql } from 'drizzle-orm';

import { db } from './client';
import { currentPosition, readActiveSessionId, readPlans, readSession, type Settings } from './queries';
import { frequentMeals, meals, planExercises, setLogs, settings, workoutPlans, workoutSessions } from './schema';

/**
 * Escritas no banco. Síncronas e curtas (o banco é local e pequeno); as telas atualizam sozinhas
 * pelo listener de mudanças (useDbQuery).
 */

// ── Configurações ────────────────────────────────────────────────────────

export function updateSettings(patch: Partial<Omit<Settings, 'id' | 'createdAt'>>) {
  db.update(settings).set(patch).where(eq(settings.id, 1)).run();
}

// ── Fichas ───────────────────────────────────────────────────────────────

/** Cria uma ficha vazia com a próxima letra livre e devolve o id. */
export function createPlan() {
  const plans = readPlans();
  const used = new Set(plans.map((p) => p.letter));
  const letter = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find((l) => !used.has(l)) ?? '#';
  const position = plans.length === 0 ? 0 : Math.max(...plans.map((p) => p.position)) + 1;
  const row = db
    .insert(workoutPlans)
    .values({ letter, name: 'Nova ficha', position, createdAt: Date.now() })
    .returning({ id: workoutPlans.id })
    .get();
  return row.id;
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
    if (activeId != null) {
      const logged = tx
        .select({ id: setLogs.id })
        .from(setLogs)
        .where(and(eq(setLogs.sessionId, activeId), isNull(setLogs.deletedAt)))
        .limit(1)
        .get();
      if (logged) {
        tx.update(workoutSessions)
          .set({ finishedAt: now, restEndsAt: null })
          .where(eq(workoutSessions.id, activeId))
          .run();
      } else {
        tx.delete(workoutSessions).where(eq(workoutSessions.id, activeId)).run();
      }
    }
    return tx.insert(workoutSessions).values({ planId, startedAt: now }).returning({ id: workoutSessions.id }).get().id;
  });
}

/**
 * Registra a série atual. Com séries restantes, começa o descanso (guardando o horário de
 * término); na última, conclui a sessão.
 */
export function logSet(sessionId: number, weightKg: number, reps: number): 'rest' | 'finished' {
  const session = readSession(sessionId);
  if (!session || session.finishedAt != null) return 'finished';
  const pos = currentPosition(session.exercises, session.logs);
  if (!pos) return 'finished';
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

  db.transaction((tx) => {
    tx.insert(setLogs)
      .values({
        sessionId,
        exerciseId: exercise.exerciseId,
        planExerciseId: exercise.id,
        setIndex: pos.setIndex,
        weightKg,
        reps,
        loggedAt: now,
      })
      .run();
    tx.update(workoutSessions)
      .set(finished ? { finishedAt: now, restEndsAt: null } : { restEndsAt: now + exercise.restSeconds * 1000 })
      .where(eq(workoutSessions.id, sessionId))
      .run();
  });
  return finished ? 'finished' : 'rest';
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
