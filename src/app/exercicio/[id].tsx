import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { DestructiveButton, Field, Input, StepperRow } from '@/components/Form';
import { PressableScale } from '@/components/PressableScale';
import { Sheet } from '@/components/Sheet';
import { formatRest } from '@/lib/format';
import { useWeight } from '@/lib/weight';
import {
  addPlanExercise,
  archivePlanExercise,
  restorePlanExercise,
  updatePlanExercise,
} from '@/db/actions';
import { useCatalog, usePlans, useSettings } from '@/db/queries';
import { showToast } from '@/stores/toastStore';
import { colors, radius } from '@/theme';

const LIMITS = {
  sets: { min: 1, max: 10 },
  reps: { min: 1, max: 50 },
  weightKg: { min: 0, max: 500 },
  rest: { min: 15, max: 600, step: 15 },
};

const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));
const normalize = (s: string) => s.trim().toLocaleLowerCase('pt-BR');

/**
 * Folha do exercício da ficha. `id` = "novo" (com `ficha`) adiciona no fim da ficha; um id de
 * plan_exercises edita ou remove. O nome reaproveita o catálogo: histórico e recordes seguem.
 */
export default function Exercicio() {
  const params = useLocalSearchParams<{ id: string; ficha?: string }>();
  const plans = usePlans();
  const settings = useSettings();
  const weight = useWeight();
  const catalog = useCatalog();

  const isNew = params.id === 'novo';
  const plan = isNew
    ? plans.find((p) => p.id === Number(params.ficha))
    : plans.find((p) => p.exercises.some((e) => e.id === Number(params.id)));
  const existing = plan?.exercises.find((e) => e.id === Number(params.id));

  // Só lê os valores na abertura.
  const [name, setName] = useState(existing?.name ?? '');
  const [sets, setSets] = useState(existing?.sets ?? 3);
  const [reps, setReps] = useState(existing?.reps ?? 10);
  const [weightKg, setWeightKg] = useState(existing?.weightKg ?? 0);
  const [rest, setRest] = useState(existing?.restSeconds ?? settings.defaultRestSeconds);

  if (!plan || (!isNew && !existing)) return null;

  // Sugestões do catálogo: o que ainda não está na ficha e combina com o que foi digitado.
  const inPlan = new Set(plan.exercises.filter((e) => e.id !== existing?.id).map((e) => normalize(e.name)));
  const typed = normalize(name);
  const suggestions = catalog
    .filter((c) => !inPlan.has(normalize(c.name)) && normalize(c.name) !== typed)
    .filter((c) => typed === '' || normalize(c.name).includes(typed))
    .slice(0, 12);
  const duplicate = inPlan.has(typed);
  const canSave = typed.length > 0 && !duplicate;

  const save = () => {
    if (!canSave) return;
    const input = { name: name.trim(), sets, reps, weightKg, restSeconds: rest };
    if (existing) updatePlanExercise(existing.id, input);
    else addPlanExercise(plan.id, input);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  const remove = () => {
    if (!existing) return;
    archivePlanExercise(existing.id);
    router.back();
    showToast(`${existing.name} removido da ficha`, () => restorePlanExercise(existing.id));
  };

  const stepWeight = (dir: -1 | 1) =>
    // Arredonda para não acumular erro de ponto flutuante (passo de lb não é exato em kg).
    setWeightKg((v) => Math.round(clamp(v + dir * weight.stepKg, LIMITS.weightKg) * 1000) / 1000);

  return (
    <Sheet title={isNew ? 'Novo exercício' : 'Editar exercício'} gap={18}>
      <Field label="Nome">
        <Input
          value={name}
          onChangeText={setName}
          placeholder="Ex.: Supino reto"
          autoCapitalize="sentences"
          autoFocus={isNew}
          returnKeyType="done"
        />
        {duplicate && (
          <AppText variant="small" color={colors.text.secondary}>
            Esse exercício já está na ficha.
          </AppText>
        )}
        {suggestions.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.chipsScroll}
            contentContainerStyle={styles.chips}>
            {suggestions.map((c) => (
              <PressableScale
                key={c.id}
                accessibilityRole="button"
                accessibilityHint="Usar este exercício"
                hitSlop={4}
                onPress={() => {
                  Haptics.selectionAsync();
                  setName(c.name);
                }}
                style={styles.chip}>
                <AppText variant="label" numberOfLines={1}>
                  {c.name}
                </AppText>
              </PressableScale>
            ))}
          </ScrollView>
        )}
      </Field>

      <View style={styles.steppers}>
        <StepperRow
          label="Séries"
          display={String(sets)}
          canDecrease={sets > LIMITS.sets.min}
          canIncrease={sets < LIMITS.sets.max}
          onStep={(d) => setSets((v) => clamp(v + d, LIMITS.sets))}
        />
        <StepperRow
          label="Repetições"
          display={String(reps)}
          canDecrease={reps > LIMITS.reps.min}
          canIncrease={reps < LIMITS.reps.max}
          onStep={(d) => setReps((v) => clamp(v + d, LIMITS.reps))}
        />
        <StepperRow
          label="Carga"
          display={weightKg > 0 ? weight.format(weightKg) : 'Sem carga'}
          canDecrease={weightKg > LIMITS.weightKg.min}
          canIncrease={weightKg < LIMITS.weightKg.max}
          onStep={stepWeight}
        />
        <StepperRow
          label="Descanso"
          display={formatRest(rest)}
          canDecrease={rest > LIMITS.rest.min}
          canIncrease={rest < LIMITS.rest.max}
          onStep={(d) => setRest((v) => clamp(v + d * LIMITS.rest.step, LIMITS.rest))}
        />
      </View>

      <ButtonPrimary
        label={isNew ? 'Adicionar à ficha' : 'Salvar'}
        tamanho="medio"
        disabled={!canSave}
        onPress={save}
      />
      {existing && <DestructiveButton label="Remover da ficha" onPress={remove} />}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // Chips correm até a borda da folha (margem negativa = padding de 24).
  chipsScroll: {
    marginHorizontal: -24,
    marginTop: 4,
  },
  chips: {
    gap: 8,
    paddingHorizontal: 24,
  },
  chip: {
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radius.full,
    backgroundColor: colors.bg.page,
  },
  steppers: {
    gap: 8,
  },
});
