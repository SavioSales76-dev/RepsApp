import { Utensils } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  name: string;
  detail: string;
  /** Texto à direita ("520 kcal"). Sem ele, a linha mostra o botão "Registrar". */
  kcalLabel?: string;
  onRegister?: () => void;
  /** Tocar na linha (editar a refeição). */
  onPress?: () => void;
};

/** Linha de refeição. Área de toque ≥ 44. */
export function MealRow({ name, detail, kcalLabel, onRegister, onPress }: Props) {
  return (
    <PressableScale
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityHint={onPress ? 'Editar refeição' : undefined}
      disabled={!onPress}
      hitSlop={2}
      onPress={onPress}
      style={styles.root}>
      <View style={styles.icon}>
        <Utensils size={20} strokeWidth={1.75} color={colors.text.primary} />
      </View>
      <View style={styles.text}>
        <AppText variant="h3" numberOfLines={1}>
          {name}
        </AppText>
        <AppText variant="small" color={colors.text.secondary} numberOfLines={1} tabular>
          {detail}
        </AppText>
      </View>
      {kcalLabel != null ? (
        <AppText variant="label" tabular>
          {kcalLabel}
        </AppText>
      ) : (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Registrar ${name}`}
          hitSlop={4}
          onPress={onRegister}
          style={styles.action}>
          <AppText variant="label" color={colors.text.onInverse}>
            Registrar
          </AppText>
        </PressableScale>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  icon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.page,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  action: {
    height: 36,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.inverse,
  },
});
