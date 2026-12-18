import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { MealsCard } from '@/components/MealsCard';
import { MetricCard } from '@/components/MetricCard';
import { PressableScale } from '@/components/PressableScale';
import { TodayWorkoutCard } from '@/components/TodayWorkoutCard';
import { formatDayLong, formatInteger, greetingFor } from '@/lib/format';
import { useWeight } from '@/lib/weight';
import { useNow } from '@/lib/useNow';
import { startSession } from '@/db/actions';
import {
  currentPosition,
  dayTotals,
  nextPlan,
  useMealsOfDay,
  usePlans,
  useSettings,
  useTodaySession,
} from '@/db/queries';
import { useDraft } from '@/stores/workoutStore';
import { colors, radius, space } from '@/theme';

/** Espaço que o menu flutuante ocupa (64) + distância da base (16) + folga. */
const TAB_BAR_CLEARANCE = 64 + 16 + 60;

export default function Hoje() {
  const weight = useWeight();
  const insets = useSafeAreaInsets();
  const nowMs = useNow(60_000);
  const now = new Date(nowMs);
  const { userName, proteinGoalG, kcalGoal } = useSettings();
  const goals = { proteinG: proteinGoalG, kcal: kcalGoal };
  const meals = useMealsOfDay(nowMs);
  const totals = dayTotals(meals);

  // Treino de hoje: em andamento, concluído hoje ou o próximo do rodízio para começar.
  const session = useTodaySession(nowMs);
  const plans = usePlans();
  const upcoming = session ? null : nextPlan(plans);
  const pos = session ? currentPosition(session.exercises, session.logs) : null;
  const draft = useDraft(session, pos);
  const finished = session?.finishedAt != null;

  const card = session
    ? {
        title: session.planName,
        done: session.logs.length,
        total: session.exercises.reduce((n, e) => n + e.sets, 0),
        nextSet: pos
          ? {
              exercise: session.exercises[pos.exerciseIndex].name,
              scheme: `${session.exercises[pos.exerciseIndex].sets} × ${draft.reps}`,
              weightLabel: weight.format(draft.weightKg),
            }
          : undefined,
        actionLabel: finished ? 'Ver resumo' : 'Continuar treino',
        onAction: () =>
          router.push({
            pathname: finished ? '/treino/[sessaoId]/concluido' : '/treino/[sessaoId]',
            params: { sessaoId: String(session.id) },
          }),
      }
    : upcoming
      ? {
          title: upcoming.name,
          done: 0,
          total: upcoming.exercises.reduce((n, e) => n + e.sets, 0),
          nextSet: upcoming.exercises[0]
            ? {
                exercise: upcoming.exercises[0].name,
                scheme: `${upcoming.exercises[0].sets} × ${upcoming.exercises[0].reps}`,
                weightLabel: weight.format(upcoming.exercises[0].weightKg),
              }
            : undefined,
          actionLabel: 'Começar treino',
          onAction: () => {
            const id = startSession(upcoming.id);
            router.push({ pathname: '/treino/[sessaoId]', params: { sessaoId: String(id) } });
          },
        }
      : null;

  const proteinLeft = Math.max(0, goals.proteinG - totals.proteinG);
  const kcalLeft = Math.max(0, goals.kcal - totals.kcal);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 8, paddingBottom: insets.bottom + TAB_BAR_CLEARANCE },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.greeting}>
          <AppText variant="small" color={colors.text.secondary}>
            {formatDayLong(now)}
          </AppText>
          <AppText variant="h2" numberOfLines={1}>
            {greetingFor(now)}, {userName}
          </AppText>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Perfil"
          onPress={() => router.push('/perfil')}
          style={styles.avatar}>
          <AppText variant="label" color={colors.text.onInverse}>
            {userName.charAt(0).toUpperCase()}
          </AppText>
        </PressableScale>
      </View>

      {card ? (
        <TodayWorkoutCard {...card} />
      ) : (
        <View style={styles.empty}>
          <AppText variant="h3">Nenhuma ficha</AppText>
          <AppText variant="small" color={colors.text.secondary}>
            Crie uma ficha em Treinos para começar.
          </AppText>
        </View>
      )}

      <View style={styles.metrics}>
        <MetricCard
          label="Proteína"
          value={`${formatInteger(totals.proteinG)} g`}
          detail={`faltam ${formatInteger(proteinLeft)} g`}
          progress={totals.proteinG / goals.proteinG}
        />
        <MetricCard
          label="Calorias"
          value={formatInteger(totals.kcal)}
          detail={`faltam ${formatInteger(kcalLeft)} kcal`}
          progress={totals.kcal / goals.kcal}
        />
      </View>

      <MealsCard
        title="Refeições"
        accessory={
          <PressableScale
            accessibilityRole="link"
            hitSlop={{ top: 13, bottom: 13, left: 8, right: 8 }}
            onPress={() => router.navigate('/refeicoes')}>
            <AppText variant="small" color={colors.text.secondary}>
              Ver tudo
            </AppText>
          </PressableScale>
        }
        meals={meals}
      />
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
    gap: space.block,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greeting: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  avatar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.inverse,
  },
  empty: {
    gap: 4,
    padding: space.cardPadding,
    borderRadius: radius.card,
    backgroundColor: colors.bg.card,
  },
  metrics: {
    flexDirection: 'row',
    gap: 16,
  },
});
