import { router } from 'expo-router';
import { Fragment } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { MealRow } from '@/components/MealRow';
import { MetricCard } from '@/components/MetricCard';
import { PressableScale } from '@/components/PressableScale';
import { TodayWorkoutCard } from '@/components/TodayWorkoutCard';
import { formatDayLong, formatInteger, formatKg, formatTime, greetingFor } from '@/lib/format';
import { mockHome } from '@/lib/mockHome';
import { currentPosition, useWorkoutStore } from '@/stores/workoutStore';
import { colors, radius, space } from '@/theme';

/** Espaço que o menu flutuante ocupa (64) + distância da base (16) + folga. */
const TAB_BAR_CLEARANCE = 64 + 16 + 60;

export default function Hoje() {
  const insets = useSafeAreaInsets();
  const now = new Date();
  const { userName, goals, totals, meals } = mockHome;
  const workout = useWorkoutStore();
  const pos = currentPosition(workout.exercises, workout.logs);
  const nextExercise = pos ? workout.exercises[pos.exerciseIndex] : null;
  const setsTotal = workout.exercises.reduce((n, e) => n + e.sets, 0);
  const finished = workout.finishedAt != null;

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

      <TodayWorkoutCard
        title={workout.planName}
        done={workout.logs.length}
        total={setsTotal}
        nextSet={
          nextExercise
            ? {
                exercise: nextExercise.name,
                scheme: `${nextExercise.sets} × ${workout.draft.reps}`,
                weightLabel: formatKg(workout.draft.weightKg),
              }
            : undefined
        }
        actionLabel={finished ? 'Ver resumo' : 'Continuar treino'}
        onAction={() =>
          router.push({
            pathname: finished ? '/treino/[sessaoId]/concluido' : '/treino/[sessaoId]',
            params: { sessaoId: workout.sessionId },
          })
        }
      />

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

      <View style={styles.mealsCard}>
        <View style={styles.mealsHeader}>
          <AppText variant="h3">Refeições</AppText>
          <PressableScale
            accessibilityRole="link"
            hitSlop={{ top: 13, bottom: 13, left: 8, right: 8 }}
            onPress={() => router.navigate('/refeicoes')}>
            <AppText variant="small" color={colors.text.secondary}>
              Ver tudo
            </AppText>
          </PressableScale>
        </View>

        {meals.map((meal, i) => (
          <Fragment key={meal.id}>
            {i > 0 && (
              <View style={styles.separator}>
                <View style={styles.separatorLine} />
              </View>
            )}
            <MealRow
              name={meal.name}
              detail={meal.kcal == null ? `Não registrado · ${formatTime(meal.at)}` : formatTime(meal.at)}
              kcalLabel={meal.kcal == null ? undefined : `${formatInteger(meal.kcal)} kcal`}
              onRegister={() => router.push('/refeicao/nova')}
            />
          </Fragment>
        ))}
      </View>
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
  metrics: {
    flexDirection: 'row',
    gap: 16,
  },
  mealsCard: {
    gap: 12,
    padding: space.cardPadding,
    borderRadius: radius.card,
    backgroundColor: colors.bg.card,
  },
  mealsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  separator: {
    paddingLeft: 56,
  },
  separatorLine: {
    height: 1,
    backgroundColor: colors.border.hairline,
  },
});
