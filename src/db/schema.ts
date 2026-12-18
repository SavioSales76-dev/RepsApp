import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Esquema do banco local (fonte da verdade do app).
 * Datas em epoch ms (inteiro). Peso sempre em kg. Exclusão lógica por archived_at / deleted_at.
 * Mudou algo aqui: rode `npm run db:generate` para criar a migração.
 */

export const workoutPlans = sqliteTable('workout_plans', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  letter: text('letter').notNull(),
  name: text('name').notNull(),
  /** Dias sugeridos, "1,4" (0 = domingo). Opcional: o treino do dia segue o rodízio. */
  weekdays: text('weekdays'),
  position: integer('position').notNull(),
  archivedAt: integer('archived_at'),
  createdAt: integer('created_at').notNull(),
});

/** Catálogo: recordes e "última vez" são por exercício daqui, valendo entre fichas. */
export const exercises = sqliteTable('exercises', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  archivedAt: integer('archived_at'),
  createdAt: integer('created_at').notNull(),
});

export const planExercises = sqliteTable(
  'plan_exercises',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    planId: integer('plan_id')
      .notNull()
      .references(() => workoutPlans.id),
    exerciseId: integer('exercise_id')
      .notNull()
      .references(() => exercises.id),
    position: integer('position').notNull(),
    sets: integer('sets').notNull(),
    reps: integer('reps').notNull(),
    weightKg: real('weight_kg').notNull(),
    restSeconds: integer('rest_seconds').notNull(),
    archivedAt: integer('archived_at'),
  },
  (t) => [index('plan_exercises_plan_idx').on(t.planId)],
);

export const workoutSessions = sqliteTable(
  'workout_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    planId: integer('plan_id')
      .notNull()
      .references(() => workoutPlans.id),
    startedAt: integer('started_at').notNull(),
    /** null = em andamento (só uma por vez). */
    finishedAt: integer('finished_at'),
    /** Horário em que o descanso termina, nunca uma contagem regressiva. */
    restEndsAt: integer('rest_ends_at'),
  },
  (t) => [index('workout_sessions_started_idx').on(t.startedAt)],
);

export const setLogs = sqliteTable(
  'set_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sessionId: integer('session_id')
      .notNull()
      .references(() => workoutSessions.id),
    exerciseId: integer('exercise_id')
      .notNull()
      .references(() => exercises.id),
    planExerciseId: integer('plan_exercise_id')
      .notNull()
      .references(() => planExercises.id),
    setIndex: integer('set_index').notNull(),
    weightKg: real('weight_kg').notNull(),
    reps: integer('reps').notNull(),
    loggedAt: integer('logged_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('set_logs_session_idx').on(t.sessionId), index('set_logs_exercise_idx').on(t.exerciseId)],
);

export const frequentMeals = sqliteTable('frequent_meals', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  kcal: integer('kcal').notNull(),
  proteinG: real('protein_g').notNull(),
  useCount: integer('use_count').notNull().default(0),
  archivedAt: integer('archived_at'),
});

export const meals = sqliteTable(
  'meals',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    eatenAt: integer('eaten_at').notNull(),
    kcal: integer('kcal').notNull(),
    proteinG: real('protein_g').notNull(),
    frequentMealId: integer('frequent_meal_id').references(() => frequentMeals.id),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('meals_eaten_idx').on(t.eatenAt)],
);

/** Linha única (id = 1). */
export const settings = sqliteTable('settings', {
  id: integer('id').primaryKey(),
  userName: text('user_name').notNull(),
  kcalGoal: integer('kcal_goal').notNull(),
  proteinGoalG: integer('protein_goal_g').notNull(),
  weeklyWorkoutGoal: integer('weekly_workout_goal').notNull(),
  defaultRestSeconds: integer('default_rest_seconds').notNull(),
  weightUnit: text('weight_unit', { enum: ['kg', 'lb'] }).notNull(),
  createdAt: integer('created_at').notNull(),
});
