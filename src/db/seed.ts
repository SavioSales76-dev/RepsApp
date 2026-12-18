import { count } from 'drizzle-orm';

import type { Db } from './client';
import { exercises, planExercises, settings, workoutPlans } from './schema';

type SeedExercise = [name: string, sets: number, reps: number, weightKg: number, restSeconds?: number];

/** Fichas de exemplo do Figma: dão um ponto de partida e podem ser editadas ou apagadas. */
const seedPlans: { letter: string; name: string; weekdays: string; exercises: SeedExercise[] }[] = [
  {
    letter: 'A',
    name: 'Peito e tríceps',
    weekdays: '1,4',
    exercises: [
      ['Supino reto', 4, 10, 60, 90],
      ['Crucifixo inclinado', 4, 12, 16],
      ['Tríceps corda', 4, 12, 25],
      ['Tríceps testa', 3, 12, 20],
    ],
  },
  {
    letter: 'B',
    name: 'Costas e bíceps',
    weekdays: '2,5',
    exercises: [
      ['Puxada frente', 4, 10, 55, 90],
      ['Remada curvada', 4, 10, 40, 90],
      ['Remada baixa', 3, 12, 45],
      ['Rosca direta', 3, 12, 25],
      ['Rosca martelo', 3, 12, 12],
    ],
  },
  {
    letter: 'C',
    name: 'Pernas',
    weekdays: '3,6',
    exercises: [
      ['Agachamento livre', 4, 8, 80, 120],
      ['Leg press', 4, 10, 180, 90],
      ['Cadeira extensora', 3, 12, 50],
      ['Mesa flexora', 3, 12, 40],
      ['Stiff', 3, 10, 50, 90],
      ['Panturrilha em pé', 4, 15, 60],
    ],
  },
  {
    letter: 'D',
    name: 'Ombros e abdômen',
    weekdays: '0',
    exercises: [
      ['Desenvolvimento', 4, 10, 20, 90],
      ['Elevação lateral', 4, 12, 10],
      ['Crucifixo inverso', 3, 12, 8],
      ['Abdominal infra', 3, 15, 0],
      ['Prancha', 3, 1, 0],
    ],
  },
];

/** Primeira abertura: configurações padrão e fichas de exemplo. Não roda de novo depois disso. */
export function seedIfEmpty(db: Db) {
  const existing = db.select({ n: count() }).from(settings).get();
  if (existing && existing.n > 0) return;

  const now = Date.now();
  db.transaction((tx) => {
    tx.insert(settings)
      .values({
        id: 1,
        userName: 'Sávio',
        kcalGoal: 2600,
        proteinGoalG: 180,
        weeklyWorkoutGoal: 5,
        defaultRestSeconds: 90,
        weightUnit: 'kg',
        createdAt: now,
      })
      .run();

    for (const [position, plan] of seedPlans.entries()) {
      const { id: planId } = tx
        .insert(workoutPlans)
        .values({ letter: plan.letter, name: plan.name, weekdays: plan.weekdays, position, createdAt: now })
        .returning({ id: workoutPlans.id })
        .get();

      for (const [i, [name, sets, reps, weightKg, restSeconds = 60]] of plan.exercises.entries()) {
        const { id: exerciseId } = tx
          .insert(exercises)
          .values({ name, createdAt: now })
          .returning({ id: exercises.id })
          .get();
        tx.insert(planExercises).values({ planId, exerciseId, position: i, sets, reps, weightKg, restSeconds }).run();
      }
    }
  });
}
