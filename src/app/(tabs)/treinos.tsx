import { router } from 'expo-router';
import { ArrowRight, Plus } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { EmptyPlanRow } from '@/components/EmptyRow';
import { IconButton } from '@/components/IconButton';
import { PressableScale } from '@/components/PressableScale';
import { WorkoutPlanCard } from '@/components/WorkoutPlanCard';
import { formatLastDone, plural } from '@/lib/format';
import { useWeight } from '@/lib/weight';
import { startSession } from '@/db/actions';
import { nextPlan, rotationAfter, usePlans, useSettings, useTodaySession } from '@/db/queries';
import { useNow } from '@/lib/useNow';
import { colors, radius, space } from '@/theme';

/** Espaço que o menu flutuante ocupa (64) + distância da base (16) + folga. */
const TAB_BAR_CLEARANCE = 64 + 16 + 60;

export default function Treinos() {
  const weight = useWeight();
  const weeklyGoal = useSettings().weeklyWorkoutGoal;
  const insets = useSafeAreaInsets();
  const now = useNow(60_000);
  const plans = usePlans();
  const session = useTodaySession(now);

  // Treino de hoje: a sessão de hoje (em andamento ou concluída); sem ela, o próximo do rodízio.
  const today = (session && plans.find((p) => p.id === session.planId)) ?? nextPlan(plans);
  // Todas as fichas na ordem do rodízio a partir da de hoje: cada uma sempre tem uma linha para
  // abrir, editar ou apagar (com uma ficha só, ela não fica escondida no card de hoje).
  const list = today ? [today, ...rotationAfter(plans, today.id)] : plans;
  const total = today ? today.exercises.reduce((n, e) => n + e.sets, 0) : 0;
  const finished = session?.finishedAt != null;

  const openPlan = (id: number) => router.push({ pathname: '/ficha/[id]', params: { id: String(id) } });
  const openSession = () => {
    if (!session) {
      if (!today) return;
      const id = startSession(today.id);
      router.push({ pathname: '/treino/[sessaoId]', params: { sessaoId: String(id) } });
      return;
    }
    router.push({
      pathname: finished ? '/treino/[sessaoId]/concluido' : '/treino/[sessaoId]',
      params: { sessaoId: String(session.id) },
    });
  };
  const status = !session
    ? `Hoje · ${plural(total, 'série', 'séries')}`
    : finished
      ? 'Hoje · concluído'
      : `Hoje · ${session.logs.length} de ${total} séries`;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 8, paddingBottom: insets.bottom + TAB_BAR_CLEARANCE },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.title}>
          <AppText variant="small" color={colors.text.secondary}>
            {plural(plans.length, 'ficha', 'fichas')} · {weeklyGoal}× por semana
          </AppText>
          <AppText variant="h1">Treinos</AppText>
        </View>
        <IconButton icon={Plus} accessibilityLabel="Nova ficha" onPress={() => router.push('/ficha/editar')} />
      </View>

      {today && (
        <View style={styles.hero}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`Abrir ficha ${today.letter}, ${today.name}`}
            onPress={() => openPlan(today.id)}
            style={styles.heroHeader}>
            <View style={styles.heroBadge}>
              <AppText variant="letter17Black" color={colors.text.onAccent}>
                {today.letter}
              </AppText>
            </View>
            <View style={styles.heroTitle}>
              <AppText variant="small" color={colors.accent.default} tabular>
                {status}
              </AppText>
              <AppText variant="h2" color={colors.text.onInverse} numberOfLines={1}>
                {today.name}
              </AppText>
            </View>
          </PressableScale>

          <View style={styles.exercises}>
            {today.exercises.map((e) => (
              <View key={e.id} style={styles.exerciseRow}>
                <AppText variant="label" color={colors.text.onInverse} numberOfLines={1} style={styles.exerciseName}>
                  {e.name}
                </AppText>
                <AppText variant="small" color={colors.text.onInverseSecondary} tabular>
                  {e.sets} × {e.reps}
                  {e.weightKg > 0 ? ` · ${weight.format(e.weightKg)}` : ''}
                </AppText>
              </View>
            ))}
          </View>

          <ButtonPrimary
            label={!session ? 'Começar treino' : finished ? 'Ver resumo' : 'Continuar treino'}
            tamanho="medio"
            iconeDireita={ArrowRight}
            onPress={openSession}
          />
        </View>
      )}

      {plans.length === 0 && (
        <View style={styles.next}>
          <EmptyPlanRow onAdd={() => router.push('/ficha/editar')} />
          <AppText variant="small" color={colors.text.secondary}>
            Monte sua primeira ficha com os exercícios que você faz. As próximas seguem em rodízio.
          </AppText>
        </View>
      )}

      {list.length > 0 && (
        <View style={styles.next}>
          <AppText variant="h3">Fichas</AppText>
          {list.map((p) => (
            <WorkoutPlanCard
              key={p.id}
              letra={p.letter}
              nome={p.name}
              meta={`${plural(p.exercises.length, 'exercício', 'exercícios')} · ${formatLastDone(p.lastDoneAt)}`}
              onPress={() => openPlan(p.id)}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg.page,
  },
  content: {
    paddingHorizontal: space.screen,
    gap: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  hero: {
    gap: 16,
    padding: space.heroPadding,
    borderRadius: radius.hero,
    backgroundColor: colors.bg.inverse,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroBadge: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.accent.default,
  },
  heroTitle: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  exercises: {
    gap: 12,
    padding: 16,
    borderRadius: radius.tile,
    backgroundColor: colors.fill.inverseSubtle,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  exerciseName: {
    flexShrink: 1,
  },
  next: {
    gap: 12,
  },
});
