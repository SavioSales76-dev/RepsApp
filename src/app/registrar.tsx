import { router } from 'expo-router';
import { Dumbbell, Utensils } from 'lucide-react-native';

import { Sheet } from '@/components/Sheet';
import { SheetOption } from '@/components/SheetOption';
import { startSession } from '@/db/actions';
import { nextPlan, useActiveSession, usePlans } from '@/db/queries';

/**
 * Folha do + (Figma 17:72): registrar um treino ou uma refeição.
 * Treino: continua o que está em andamento; sem treino aberto, começa a próxima ficha do rodízio.
 */
export default function Registrar() {
  const session = useActiveSession();
  const plans = usePlans();

  const upcoming = session ? null : nextPlan(plans);
  const plan = plans.find((p) => p.id === (session?.planId ?? upcoming?.id));

  const workoutDetail = session
    ? `Continuar ${plan ? `${plan.letter} · ` : ''}${session.planName}`
    : upcoming
      ? `Começar ${upcoming.letter} · ${upcoming.name}`
      : 'Crie uma ficha em Treinos';

  const onWorkout = () => {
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
      <SheetOption icon={Dumbbell} title="Treino" detail={workoutDetail} onPress={onWorkout} />
      <SheetOption
        icon={Utensils}
        title="Refeição"
        detail="Calorias e proteína"
        onPress={() => router.replace('/refeicao/nova')}
      />
    </Sheet>
  );
}
