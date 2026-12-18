import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { pastSessions } from '@/lib/mockData';
import { useMealsStore } from '@/stores/mealsStore';
import { usePlansStore } from '@/stores/plansStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useWorkoutStore } from '@/stores/workoutStore';

/**
 * Exporta tudo em JSON e abre a folha de compartilhar do sistema (no web, baixa o arquivo).
 * Peso sempre em kg e datas em epoch ms, como no banco.
 */
export async function exportData() {
  const { update: _update, ...settings } = useSettingsStore.getState();
  const { plans } = usePlansStore.getState();
  const { meals, frequent } = useMealsStore.getState();
  const workout = useWorkoutStore.getState();

  const data = {
    app: 'REPS',
    version: 1,
    exportedAt: Date.now(),
    settings,
    plans,
    sessions: [
      ...pastSessions.map((s) => ({ id: s.id, planId: s.planId, finishedAt: s.finishedAt, volumeKg: s.volumeKg, tops: s.tops })),
      {
        id: workout.sessionId,
        planId: workout.planId,
        startedAt: workout.startedAt,
        finishedAt: workout.finishedAt,
        sets: workout.logs,
      },
    ],
    meals: meals.filter((m) => m.kcal != null),
    frequentMeals: frequent,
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
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Exportar dados', UTI: 'public.json' });
}
