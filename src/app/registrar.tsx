import { router } from 'expo-router';
import { Dumbbell, Utensils } from 'lucide-react-native';

import { Sheet } from '@/components/Sheet';
import { SheetOption } from '@/components/SheetOption';
import { startSession } from '@/db/actions';
import { currentPosition, nextPlan, useActiveSession, usePlans } from '@/db/queries';
import { useWeight } from '@/lib/weight';
import { useDraft } from '@/stores/workoutStore';

/** Folha do + (Figma 17:72): registrar a próxima série ou uma refeição. */
export default function Registrar() {
  const weight = useWeight();
  const session = useActiveSession();
  const plans = usePlans();

  // Série: a próxima do treino em andamento; sem treino aberto, começa a próxima ficha do rodízio.
  const pos = session ? currentPosition(session.exercises, session.logs) : null;
  const draft = useDraft(session, pos);
  const exercise = session && pos ? session.exercises[pos.exerciseIndex] : null;
  const upcoming = session ? null : nextPlan(plans);
  const setDetail = exercise
    ? `${exercise.name} · ${exercise.sets} × ${draft.reps} · ${weight.format(draft.weightKg)}`
    : upcoming
      ? `Começar ${upcoming.letter} · ${upcoming.name}`
      : 'Crie uma ficha em Treinos';

  const onSet = () => {
    if (session) {
      router.replace({ pathname: '/treino/[sessaoId]', params: { sessaoId: String(session.id) } });
    } else if (upcoming) {
      const id = startSession(upcoming.id);
      router.replace({ pathname: '/treino/[sessaoId]', params: { sessaoId: String(id) } });
    } else {
      router.replace('/treinos');
    }
  };

  return (
    <Sheet title="Registrar">
      <SheetOption icon={Dumbbell} title="Série" detail={setDetail} onPress={onSet} />
      <SheetOption
        icon={Utensils}
        title="Refeição"
        detail="Calorias e proteína"
        onPress={() => router.replace('/refeicao/nova')}
      />
    </Sheet>
  );
}
