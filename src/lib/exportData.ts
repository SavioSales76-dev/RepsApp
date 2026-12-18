import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { db } from '@/db/client';
import {
  exercises,
  frequentMeals,
  meals,
  planExercises,
  setLogs,
  settings,
  workoutPlans,
  workoutSessions,
} from '@/db/schema';

/**
 * Exporta todas as tabelas em JSON e abre a folha de compartilhar do sistema (no web, baixa o
 * arquivo). Inclui as linhas arquivadas e apagadas: é uma cópia completa dos dados.
 */
export async function exportData() {
  const data = {
    app: 'REPS',
    version: 1,
    exportedAt: Date.now(),
    settings: db.select().from(settings).get(),
    workoutPlans: db.select().from(workoutPlans).all(),
    exercises: db.select().from(exercises).all(),
    planExercises: db.select().from(planExercises).all(),
    workoutSessions: db.select().from(workoutSessions).all(),
    setLogs: db.select().from(setLogs).all(),
    meals: db.select().from(meals).all(),
    frequentMeals: db.select().from(frequentMeals).all(),
  };

  const json = JSON.stringify(data, null, 2);
  const date = new Date().toISOString().slice(0, 10);
  const name = `reps-${date}.json`;

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(json);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Exportar dados',
    UTI: 'public.json',
  });
}
