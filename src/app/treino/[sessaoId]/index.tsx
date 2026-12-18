import * as Haptics from 'expo-haptics';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ArrowDown, ArrowUp, Check, Timer, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { ConfirmAlert } from '@/components/ConfirmAlert';
import { IconButton } from '@/components/IconButton';
import { RestTimerBar } from '@/components/RestTimerBar';
import { Reveal } from '@/components/Reveal';
import { ScrollEdgeFade } from '@/components/ScrollEdgeFade';
import { SetProgress } from '@/components/SetProgress';
import { SetsCard, type SetRowData } from '@/components/SetsCard';
import { Stepper } from '@/components/Stepper';
import { logSet, skipRest, undoSet } from '@/db/actions';
import { currentPosition, useSession } from '@/db/queries';
import { formatCountdown, formatElapsed } from '@/lib/format';
import { useWeight } from '@/lib/weight';
import { useNow } from '@/lib/useNow';
import { useScreenAwake } from '@/lib/useScreenAwake';
import { showToast, useToast } from '@/stores/toastStore';
import { useDraft } from '@/stores/workoutStore';
import { colors, radius, space } from '@/theme';

const BOTTOM_CLEARANCE = 64 + 16 + 60;

export default function TreinoRegistrando() {
  const weight = useWeight();
  useScreenAwake('treino');
  const insets = useSafeAreaInsets();
  const [confirmExit, setConfirmExit] = useState(false);

  const sessionId = Number(useLocalSearchParams<{ sessaoId: string }>().sessaoId);
  const session = useSession(sessionId);
  const exercises = session?.exercises ?? [];
  const logs = session?.logs ?? [];
  const restEndsAt = session?.restEndsAt ?? null;
  const pos = currentPosition(exercises, logs);
  const draft = useDraft(session, pos);

  const now = useNow(250);
  const resting = restEndsAt != null && restEndsAt > now;

  // O descanso acaba sozinho quando o horário de término passa. Haptic leve só se acabou agora
  // (não ao reabrir o app bem depois do fim, nem ao tocar em "Pular").
  useEffect(() => {
    if (restEndsAt == null || restEndsAt > now) return;
    if (now - restEndsAt < 1500) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    skipRest(sessionId);
  }, [restEndsAt, now, sessionId]);

  // O exercício em que a tela abriu já aparece no lugar; os seguintes entram com transição.
  const [openedOnExercise] = useState(() => pos?.exerciseIndex ?? 0);

  // Botão voltar do Android: pede confirmação em vez de sair.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        setConfirmExit(true);
        return true;
      });
      return () => sub.remove();
    }, []),
  );

  if (!session || session.finishedAt != null || !pos) return null;
  const { planName, startedAt } = session;
  const exercise = exercises[pos.exerciseIndex];
  const total = exercises.reduce((n, e) => n + e.sets, 0);
  const exerciseLogs = logs.filter((l) => l.planExerciseId === exercise.id);
  const vsLast = exercise.lastWeightKg == null ? null : draft.weightKg - exercise.lastWeightKg;

  const rows: SetRowData[] = Array.from({ length: exercise.sets }, (_, i) => {
    const log = exerciseLogs.find((l) => l.setIndex === i);
    if (log)
      return { index: i, status: 'done', statusLabel: 'Feita', detail: `${weight.format(log.weightKg)} × ${log.reps}` };
    if (i === pos.setIndex)
      return {
        index: i,
        status: 'current',
        statusLabel: resting ? 'Próxima' : 'Agora',
        detail: `${weight.format(draft.weightKg)} × ${draft.reps}`,
      };
    return {
      index: i,
      status: 'pending',
      statusLabel: 'Pendente',
      detail: `${weight.format(draft.weightKg)} × ${draft.reps}`,
    };
  });

  const register = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const { status, logId } = logSet(sessionId, draft.weightKg, draft.reps);
    if (status === 'finished') {
      useToast.getState().hide();
      router.replace({ pathname: '/treino/[sessaoId]/concluido', params: { sessaoId: String(sessionId) } });
    } else if (logId != null) {
      // Errou a carga ou as reps: desfazer volta a série para editar.
      showToast('Série registrada', () => undoSet(sessionId, logId));
    }
  };

  const leave = () => {
    setConfirmExit(false);
    router.dismissTo('/');
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 8, paddingBottom: insets.bottom + BOTTOM_CLEARANCE },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.nav}>
          <IconButton icon={X} accessibilityLabel="Sair do treino" onPress={() => setConfirmExit(true)} />
          <View style={styles.navTitle}>
            <AppText variant="label" numberOfLines={1}>
              {planName}
            </AppText>
            <AppText variant="small" color={colors.text.secondary}>
              Exercício {pos.exerciseIndex + 1} de {exercises.length}
            </AppText>
          </View>
          <View
            style={styles.elapsed}
            accessible
            accessibilityLabel={`Tempo de treino ${formatElapsed(now - startedAt)}`}>
            <Timer size={18} strokeWidth={1.75} color={colors.text.primary} />
            <AppText variant="label" tabular>
              {formatElapsed(now - startedAt)}
            </AppText>
          </View>
        </View>

        <View style={styles.progress}>
          <SetProgress done={logs.length} total={total} surface="light" />
        </View>

        <Reveal key={exercise.id} animate={pos.exerciseIndex !== openedOnExercise} style={styles.exercise}>
          <AppText variant="h1" numberOfLines={2}>
            {exercise.name}
          </AppText>
          <AppText variant="small" color={colors.text.secondary}>
            {exercise.sets} séries × {exercise.reps}
            {exercise.lastWeightKg != null && ` · última vez ${weight.format(exercise.lastWeightKg)}`}
          </AppText>
        </Reveal>

        <View style={styles.setCard}>
          <View style={styles.setHeader}>
            <AppText variant="label" color={colors.text.onInverse}>
              Série {pos.setIndex + 1} de {exercise.sets}
            </AppText>
            {vsLast != null && vsLast !== 0 && (
              <View style={styles.chip}>
                {vsLast > 0 ? (
                  <ArrowUp size={14} strokeWidth={2.5} color={colors.accent.default} />
                ) : (
                  <ArrowDown size={14} strokeWidth={2.5} color={colors.text.onInverseSecondary} />
                )}
                <AppText variant="label" tabular color={vsLast > 0 ? colors.accent.default : colors.text.onInverse}>
                  {weight.format(Math.abs(vsLast))}
                </AppText>
                <AppText variant="small" color={colors.text.onInverseSecondary}>
                  vs. última
                </AppText>
              </View>
            )}
          </View>
          <View style={styles.steppers}>
            <Stepper
              label="Carga"
              value={weight.number(draft.weightKg)}
              unit={weight.unit}
              onDecrease={() => draft.adjustWeight(-1, weight.stepKg)}
              onIncrease={() => draft.adjustWeight(1, weight.stepKg)}
            />
            <Stepper
              label="Repetições"
              value={String(draft.reps)}
              unit="reps"
              onDecrease={() => draft.adjustReps(-1)}
              onIncrease={() => draft.adjustReps(1)}
            />
          </View>
        </View>

        <ButtonPrimary
          label={resting ? `Registrar série ${pos.setIndex + 1}` : 'Registrar série'}
          iconeEsquerda={Check}
          onPress={register}
        />

        <SetsCard rows={rows} />
      </ScrollView>

      <ScrollEdgeFade bottomInset={insets.bottom} />

      {resting && (
        <RestTimerBar
          remainingLabel={formatCountdown(restEndsAt - now)}
          bottomInset={insets.bottom}
          onSkip={() => skipRest(sessionId)}
        />
      )}

      <ConfirmAlert
        visible={confirmExit}
        title="Sair do treino?"
        message={
          logs.length === 0
            ? 'Você pode começar depois pela tela Hoje.'
            : `${logs.length === 1 ? 'A série feita fica salva' : `As ${logs.length} séries feitas ficam salvas`}. Você pode continuar depois pela tela Hoje.`
        }
        primaryLabel="Continuar treino"
        secondaryLabel="Sair do treino"
        onPrimary={() => setConfirmExit(false)}
        onSecondary={leave}
        onDismiss={() => setConfirmExit(false)}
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
    gap: 8,
  },
  navTitle: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  elapsed: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
  },
  progress: {
    flexDirection: 'row',
  },
  exercise: {
    gap: 4,
  },
  setCard: {
    gap: 12,
    padding: 16,
    borderRadius: radius.set,
    backgroundColor: colors.bg.inverse,
  },
  setHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 6,
    paddingRight: 4,
    paddingTop: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
    paddingRight: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: colors.fill.inverseSubtle,
  },
  steppers: {
    flexDirection: 'row',
    gap: 12,
  },
});
