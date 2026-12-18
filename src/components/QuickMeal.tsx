import { Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  nome: string;
  kcalLabel: string;
  proteinLabel: string;
  onAdd?: () => void;
};

/** Refeição frequente: registra com 1 toque (Figma 21:164). Raio 24, padding 14. */
export function QuickMeal({ nome, kcalLabel, proteinLabel, onAdd }: Props) {
  return (
    <View style={styles.root}>
      <AppText variant="label" numberOfLines={2} style={styles.name}>
        {nome}
      </AppText>
      <View style={styles.footer}>
        <View>
          <AppText variant="small" color={colors.text.secondary} tabular>
            {kcalLabel}
          </AppText>
          <AppText variant="small" color={colors.text.secondary} tabular>
            {proteinLabel}
          </AppText>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Registrar ${nome}`}
          hitSlop={4}
          onPress={onAdd}
          style={styles.add}>
          <Plus size={18} strokeWidth={2.25} color={colors.text.onInverse} />
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: 156,
    gap: 12,
    padding: 14,
    borderRadius: radius.inner,
    backgroundColor: colors.bg.card,
  },
  name: {
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  add: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.inverse,
  },
});
