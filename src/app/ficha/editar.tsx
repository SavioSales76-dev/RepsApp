import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { ConfirmAlert } from '@/components/ConfirmAlert';
import { DestructiveButton, Field, Input } from '@/components/Form';
import { PressableScale } from '@/components/PressableScale';
import { Sheet } from '@/components/Sheet';
import { weekdayInitials, weekdaysShort } from '@/lib/format';
import { archivePlan, createPlan, freeLetter, restorePlan, updatePlan } from '@/db/actions';
import { usePlans } from '@/db/queries';
import { showToast } from '@/stores/toastStore';
import { colors, radius } from '@/theme';

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
/** Semana começando na segunda (0 = domingo). */
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const weekdayNames = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/**
 * Folha da ficha: com `id`, edita nome, letra e dias e permite apagar; sem `id`, cria uma ficha
 * nova e abre a tela dela. Letra já usada por outra ficha troca com ela.
 */
export default function EditarFicha() {
  const params = useLocalSearchParams<{ id?: string }>();
  const plans = usePlans();
  const plan = params.id ? plans.find((p) => p.id === Number(params.id)) : undefined;
  const isNew = params.id == null;

  // Só lê a ficha na abertura: o que muda no banco depois não sobrescreve o que está sendo editado.
  const [name, setName] = useState(plan?.name ?? '');
  const [letter, setLetter] = useState(() => plan?.letter ?? freeLetter());
  const [weekdays, setWeekdays] = useState<number[]>(plan?.weekdays ?? []);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!isNew && !plan) return null;

  const owner = plans.find((p) => p.letter === letter && p.id !== plan?.id);
  const canSave = name.trim().length > 0;

  const toggleDay = (day: number) => {
    Haptics.selectionAsync();
    setWeekdays((list) => (list.includes(day) ? list.filter((d) => d !== day) : [...list, day]));
  };

  const save = () => {
    if (!canSave) return;
    const input = { name: name.trim(), letter, weekdays };
    if (plan) {
      updatePlan(plan.id, input);
      router.back();
    } else {
      const id = createPlan(input);
      router.replace({ pathname: '/ficha/[id]', params: { id: String(id) } });
    }
  };

  const remove = () => {
    if (!plan) return;
    setConfirmDelete(false);
    archivePlan(plan.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    router.dismissTo('/treinos');
    showToast(`Ficha ${plan.letter} apagada`, () => restorePlan(plan.id));
  };

  return (
    <Sheet title={isNew ? 'Nova ficha' : 'Editar ficha'} gap={18}>
      <Field label="Nome">
        <Input
          value={name}
          onChangeText={setName}
          placeholder="Ex.: Peito e tríceps"
          autoCapitalize="sentences"
          autoFocus={isNew}
          returnKeyType="done"
          onSubmitEditing={save}
        />
      </Field>

      <Field label="Letra">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.lettersScroll}
          contentContainerStyle={styles.letters}>
          {LETTERS.map((l) => {
            const active = l === letter;
            return (
              <PressableScale
                key={l}
                accessibilityRole="button"
                accessibilityLabel={`Letra ${l}`}
                accessibilityState={{ selected: active }}
                onPress={() => {
                  Haptics.selectionAsync();
                  setLetter(l);
                }}
                style={[styles.circle, active && styles.circleActive]}>
                <AppText variant="label" color={active ? colors.text.onInverse : colors.text.primary}>
                  {l}
                </AppText>
              </PressableScale>
            );
          })}
        </ScrollView>
        {owner && (
          <AppText variant="small" color={colors.text.secondary}>
            {`A ficha ${owner.name} passa a ser ${plan?.letter ?? freeLetter()}.`}
          </AppText>
        )}
      </Field>

      <Field label="Dias sugeridos">
        <View style={styles.days}>
          {WEEK.map((day) => {
            const active = weekdays.includes(day);
            return (
              <PressableScale
                key={day}
                accessibilityRole="checkbox"
                accessibilityLabel={weekdayNames[day]}
                accessibilityState={{ checked: active }}
                accessibilityHint={weekdaysShort[day]}
                onPress={() => toggleDay(day)}
                style={styles.dayCell}>
                <View style={[styles.day, active && styles.circleActive]}>
                  <AppText variant="label" color={active ? colors.text.onInverse : colors.text.primary}>
                    {weekdayInitials[day]}
                  </AppText>
                </View>
              </PressableScale>
            );
          })}
        </View>
        <AppText variant="small" color={colors.text.secondary}>
          O treino do dia segue o rodízio. Os dias servem só de sugestão.
        </AppText>
      </Field>

      <ButtonPrimary
        label={isNew ? 'Criar ficha' : 'Salvar'}
        tamanho="medio"
        disabled={!canSave}
        onPress={save}
      />
      {plan && <DestructiveButton label="Apagar ficha" onPress={() => setConfirmDelete(true)} />}

      <ConfirmAlert
        visible={confirmDelete}
        title={`Apagar a ficha ${plan?.letter ?? ''}?`}
        message="Os treinos já feitos continuam no histórico e nos recordes."
        primaryLabel="Apagar ficha"
        secondaryLabel="Cancelar"
        onPrimary={remove}
        onSecondary={() => setConfirmDelete(false)}
        onDismiss={() => setConfirmDelete(false)}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // Letras correm até a borda da folha (margem negativa = padding de 24).
  lettersScroll: {
    marginHorizontal: -24,
    marginTop: 2,
  },
  letters: {
    gap: 8,
    paddingHorizontal: 24,
  },
  days: {
    flexDirection: 'row',
    marginTop: 2,
  },
  // Cada dia ocupa 1/7 da largura (cabe em telas de 360) com toque de 44 de altura.
  dayCell: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.page,
  },
  circle: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.page,
  },
  circleActive: {
    backgroundColor: colors.bg.inverse,
  },
});
