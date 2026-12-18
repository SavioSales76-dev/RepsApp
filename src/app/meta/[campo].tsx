import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ButtonPrimary } from '@/components/ButtonPrimary';
import { PressableScale } from '@/components/PressableScale';
import { Sheet } from '@/components/Sheet';
import { formatInteger, formatRest } from '@/lib/format';
import { updateSettings } from '@/db/actions';
import { useSettings } from '@/db/queries';
import { colors, radius } from '@/theme';

type Key = 'kcalGoal' | 'proteinGoalG' | 'weeklyWorkoutGoal' | 'defaultRestSeconds';

/** Cada meta editável: passo, limites e como mostrar o valor. */
const fields: Record<
  string,
  {
    key: Key;
    title: string;
    hint: string;
    step: number;
    min: number;
    max: number;
    format: (v: number) => string;
    unit: string;
  }
> = {
  calorias: {
    key: 'kcalGoal',
    title: 'Calorias',
    hint: 'Meta diária',
    step: 50,
    min: 1000,
    max: 6000,
    format: formatInteger,
    unit: 'kcal',
  },
  proteina: {
    key: 'proteinGoalG',
    title: 'Proteína',
    hint: 'Meta diária',
    step: 5,
    min: 40,
    max: 400,
    format: formatInteger,
    unit: 'g',
  },
  treinos: {
    key: 'weeklyWorkoutGoal',
    title: 'Treinos por semana',
    hint: 'Meta semanal',
    step: 1,
    min: 1,
    max: 7,
    format: String,
    unit: '',
  },
  descanso: {
    key: 'defaultRestSeconds',
    title: 'Descanso padrão',
    hint: 'Entre séries, em exercícios novos',
    step: 15,
    min: 15,
    max: 300,
    format: formatRest,
    unit: 'min',
  },
};

/** Folha para editar uma meta do Perfil com − e +. */
export default function EditarMeta() {
  const { campo } = useLocalSearchParams<{ campo: string }>();
  const field = fields[campo ?? ''];
  const settings = useSettings();
  const current = field ? settings[field.key] : 0;
  const [value, setValue] = useState(current);

  if (!field) return null;

  const change = (dir: number) => {
    const next = Math.min(field.max, Math.max(field.min, value + dir * field.step));
    if (next === value) return;
    Haptics.selectionAsync();
    setValue(next);
  };

  const save = () => {
    updateSettings({ [field.key]: value });
    router.back();
  };

  return (
    <Sheet title={field.title}>
      <AppText variant="small" color={colors.text.secondary} style={styles.hint}>
        {field.hint}
      </AppText>
      <View style={styles.editor}>
        <Round
          icon={Minus}
          label={`Diminuir ${field.title.toLowerCase()}`}
          disabled={value <= field.min}
          onPress={() => change(-1)}
        />
        <View style={styles.value} accessibilityLiveRegion="polite">
          <AppText variant="number40Black" tabular numberOfLines={1}>
            {field.format(value)}
          </AppText>
          {field.unit !== '' && (
            <AppText variant="small" color={colors.text.secondary}>
              {field.unit}
            </AppText>
          )}
        </View>
        <Round
          icon={Plus}
          label={`Aumentar ${field.title.toLowerCase()}`}
          disabled={value >= field.max}
          onPress={() => change(1)}
        />
      </View>
      <ButtonPrimary label="Salvar" tamanho="medio" disabled={value === current} onPress={save} />
    </Sheet>
  );
}

function Round({
  icon: Icon,
  label,
  disabled,
  onPress,
}: {
  icon: typeof Plus;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.round}>
      <Icon size={24} strokeWidth={2.25} color={disabled ? colors.text.secondary : colors.text.primary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  hint: {
    marginTop: -12,
  },
  editor: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 8,
  },
  value: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
  },
  round: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.page,
  },
});
