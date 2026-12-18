import { Dumbbell, Utensils, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  icon: LucideIcon;
  /** Rótulo do botão preto à direita ("Criar ficha", "Adicionar"). */
  actionLabel: string;
  accessibilityLabel: string;
  onAdd: () => void;
};

/**
 * Esqueleto de uma linha da lista (estado vazio): ícone em círculo, duas barras no lugar do
 * texto e o botão preto de adicionar, como a linha pendente do Figma.
 */
function EmptyRow({ icon: Icon, actionLabel, accessibilityLabel, onAdd }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.icon} accessibilityElementsHidden importantForAccessibility="no">
        <Icon size={20} strokeWidth={1.75} color={colors.text.secondary} />
      </View>
      <View style={styles.bars} accessibilityElementsHidden importantForAccessibility="no">
        <View style={[styles.bar, styles.barTitle]} />
        <View style={[styles.bar, styles.barDetail]} />
      </View>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        hitSlop={4}
        onPress={onAdd}
        style={styles.action}>
        <AppText variant="label" color={colors.text.onInverse}>
          {actionLabel}
        </AppText>
      </PressableScale>
    </View>
  );
}

/** Treinos sem fichas: esqueleto no formato do WorkoutPlanCard (card de 76). */
export function EmptyPlanRow({ onAdd }: { onAdd: () => void }) {
  return (
    <View style={styles.planCard}>
      <EmptyRow icon={Dumbbell} actionLabel="Criar ficha" accessibilityLabel="Criar ficha" onAdd={onAdd} />
    </View>
  );
}

/** Dia sem refeições: esqueleto no formato do MealRow, dentro do card do dia. */
export function EmptyMealRow({ onAdd }: { onAdd: () => void }) {
  return <EmptyRow icon={Utensils} actionLabel="Adicionar" accessibilityLabel="Adicionar refeição" onAdd={onAdd} />;
}

const styles = StyleSheet.create({
  planCard: {
    height: 76,
    justifyContent: 'center',
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: colors.bg.card,
  },
  row: {
    height: 44,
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
  bars: {
    flex: 1,
    gap: 8,
  },
  bar: {
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.bg.page,
  },
  barTitle: {
    width: '70%',
  },
  barDetail: {
    width: '40%',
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
