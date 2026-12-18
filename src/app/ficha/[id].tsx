import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, ChevronLeft, Ellipsis, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { ConfirmAlert } from '@/components/ConfirmAlert';
import { EXERCISE_ROW_HEIGHT, ExerciseRow } from '@/components/ExerciseRow';
import { IconButton } from '@/components/IconButton';
import { PressableScale } from '@/components/PressableScale';
import { ScrollEdgeFade } from '@/components/ScrollEdgeFade';
import { SortableList } from '@/components/SortableList';
import { formatRest, formatWeekdays, plural } from '@/lib/format';
import { useWeight } from '@/lib/weight';
import { moveExercise, startSession } from '@/db/actions';
import { estimateMinutes, useActiveSession, usePlans } from '@/db/queries';
import { colors, radius, space } from '@/theme';

/** Botão de 56 + distância da base (16) + folga para o conteúdo passar por baixo. */
const BOTTOM_CLEARANCE = 56 + 16 + 40;

export default function Ficha() {
  const weight = useWeight();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const plan = usePlans().find((p) => p.id === Number(id));
  const session = useActiveSession();
  const [confirmSwitch, setConfirmSwitch] = useState(false);

  if (!plan) return null;

  const isCurrent = session != null && session.planId === plan.id;
  const otherInProgress = session != null && !isCurrent && session.logs.length > 0;

  const goToSession = (sessaoId: number) =>
    router.push({ pathname: '/treino/[sessaoId]', params: { sessaoId: String(sessaoId) } });
  const start = () => goToSession(startSession(plan.id));
  const onStart = () => {
    if (isCurrent) goToSession(session.id);
    else if (otherInProgress) setConfirmSwitch(true);
    else start();
  };

  const chips = [
    plural(plan.exercises.length, 'exercício', 'exercícios'),
    ...(plan.exercises.length > 0 ? [`~${estimateMinutes(plan)} min`] : []),
    ...(plan.weekdays.length > 0 ? [formatWeekdays(plan.weekdays)] : []),
  ];

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 8, paddingBottom: insets.bottom + BOTTOM_CLEARANCE },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.nav}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Voltar para Treinos"
            onPress={() => (router.canGoBack() ? router.back() : router.navigate('/treinos'))}
            style={styles.back}>
            <ChevronLeft size={22} strokeWidth={2} color={colors.text.primary} />
            <AppText variant="label">Treinos</AppText>
          </PressableScale>
          <IconButton
            icon={Ellipsis}
            accessibilityLabel="Editar ficha"
            onPress={() => router.push({ pathname: '/ficha/editar', params: { id: String(plan.id) } })}
          />
        </View>

        <View style={styles.header}>
          <View style={styles.badge}>
            <AppText variant="number24Black" color={colors.text.onAccent}>
              {plan.letter}
            </AppText>
          </View>
          <View style={styles.title}>
            <AppText variant="small" color={colors.text.secondary}>
              Ficha {plan.letter}
            </AppText>
            <AppText variant="number24Bold" numberOfLines={1}>
              {plan.name}
            </AppText>
          </View>
        </View>

        <View style={styles.chips}>
          {chips.map((c) => (
            <View key={c} style={styles.chip}>
              <AppText variant="small">{c}</AppText>
            </View>
          ))}
        </View>

        <View style={styles.exercises}>
          <View style={styles.exercisesHeader}>
            <AppText variant="h3">Exercícios</AppText>
            {plan.exercises.length > 1 && (
              <AppText variant="small" color={colors.text.secondary}>
                Segure para reordenar
              </AppText>
            )}
          </View>

          <SortableList
            items={plan.exercises}
            keyOf={(e) => String(e.id)}
            itemHeight={EXERCISE_ROW_HEIGHT}
            gap={10}
            onMove={(from, to) => moveExercise(plan.id, from, to)}
            renderItem={(e, i) => (
              <ExerciseRow
                onPress={() => router.push({ pathname: '/exercicio/[id]', params: { id: String(e.id) } })}
                ordem={i + 1}
                nome={e.name}
                detalhe={[
                  `${e.sets} × ${e.reps}`,
                  ...(e.weightKg > 0 ? [weight.format(e.weightKg)] : []),
                  `descanso ${formatRest(e.restSeconds)}`,
                ].join(' · ')}
              />
            )}
          />

          {plan.exercises.length === 0 && (
            <AppText variant="small" color={colors.text.secondary}>
              Adicione os exercícios na ordem em que você faz.
            </AppText>
          )}

          <PressableScale
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: '/exercicio/[id]', params: { id: 'novo', ficha: String(plan.id) } })
            }
            style={styles.add}>
            <Plus size={20} strokeWidth={1.75} color={colors.text.secondary} />
            <AppText variant="label" color={colors.text.secondary}>
              Adicionar exercício
            </AppText>
          </PressableScale>
        </View>
      </ScrollView>

      <ScrollEdgeFade bottomInset={insets.bottom} />
      {plan.exercises.length > 0 && (
        <View style={[styles.footer, { bottom: insets.bottom + 16 }]}>
          <ButtonPrimary
            label={isCurrent ? 'Continuar treino' : 'Começar treino'}
            iconeDireita={ArrowRight}
            onPress={onStart}
          />
        </View>
      )}

      <ConfirmAlert
        visible={confirmSwitch}
        title="Trocar de treino?"
        message={`${session?.planName} está em andamento. ${
          session?.logs.length === 1
            ? 'A série feita fica salva'
            : `As ${session?.logs.length} séries feitas ficam salvas`
        } e ele é encerrado.`}
        primaryLabel="Começar este treino"
        secondaryLabel="Cancelar"
        onPrimary={() => {
          setConfirmSwitch(false);
          start();
        }}
        onSecondary={() => setConfirmSwitch(false)}
        onDismiss={() => setConfirmSwitch(false)}
      />
    </View>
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
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingLeft: 8,
    paddingRight: 16,
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  badge: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.card,
    backgroundColor: colors.accent.default,
  },
  title: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    height: 32,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
  },
  exercises: {
    gap: 10,
  },
  exercisesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  add: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.text.secondary,
    borderRadius: radius.inner,
  },
  footer: {
    position: 'absolute',
    left: space.screen,
    right: space.screen,
  },
});
