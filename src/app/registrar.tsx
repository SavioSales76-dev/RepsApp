import { router } from 'expo-router';
import { Dumbbell, Utensils } from 'lucide-react-native';

import { Sheet } from '@/components/Sheet';
import { SheetOption } from '@/components/SheetOption';
import { formatTime } from '@/lib/format';
import { useNow } from '@/lib/useNow';
import { useWeight } from '@/lib/weight';
import { pendingMeal, useMealsStore } from '@/stores/mealsStore';
import { rotationAfter, usePlansStore } from '@/stores/plansStore';
import { currentPosition, useWorkoutStore } from '@/stores/workoutStore';

/** Folha do + (Figma 17:72): registrar a próxima série ou uma refeição. */
export default function Registrar() {
  const weight = useWeight();
  const workout = useWorkoutStore();
  const plans = usePlansStore((s) => s.plans);
  const meals = useMealsStore((s) => s.meals);
  const now = useNow(60_000);

  // Série: a próxima do treino em andamento; sem treino aberto, começa a próxima ficha do rodízio.
  const pos = workout.finishedAt == null ? currentPosition(workout.exercises, workout.logs) : null;
  const exercise = pos ? workout.exercises[pos.exerciseIndex] : null;
  const nextPlan = rotationAfter(plans, workout.planId)[0] ?? plans[0];
  const setDetail = exercise
    ? `${exercise.name} · ${exercise.sets} × ${exercise.reps} · ${weight.format(workout.draft.weightKg)}`
    : nextPlan
      ? `Começar ${nextPlan.letter} · ${nextPlan.name}`
      : 'Crie uma ficha em Treinos';

  const onSet = () => {
    if (exercise) {
      router.replace(`/treino/${workout.sessionId}`);
    } else if (nextPlan) {
      const sessionId = workout.startPlan(nextPlan);
      router.replace(`/treino/${sessionId}`);
    } else {
      router.replace('/treinos');
    }
  };

  // Refeição: a prevista que já passou do horário, senão a próxima prevista.
  const pending = pendingMeal(meals, now);
  const mealDetail = !pending
    ? 'Calorias e proteína'
    : pending.eatenAt <= now
      ? `${pending.name} pendente`
      : `${pending.name} às ${formatTime(new Date(pending.eatenAt))}`;

  const onMeal = () =>
    router.replace(pending ? { pathname: '/refeicao/nova', params: { pendente: pending.id } } : '/refeicao/nova');

  return (
    <Sheet title="Registrar">
      <SheetOption icon={Dumbbell} title="Série" detail={setDetail} onPress={onSet} />
      <SheetOption icon={Utensils} title="Refeição" detail={mealDetail} onPress={onMeal} />
    </Sheet>
  );
}
