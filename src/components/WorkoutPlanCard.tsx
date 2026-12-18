import { ChevronRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  letra: string;
  nome: string;
  meta: string;
  onPress?: () => void;
};

/** Ficha de treino na aba Treinos (Figma 21:156). */
export function WorkoutPlanCard({ letra, nome, meta, onPress }: Props) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Ficha ${letra}, ${nome}, ${meta}`}
      onPress={onPress}
      style={styles.root}>
      <View style={styles.badge}>
        <AppText variant="letter17Black">
          {letra}
        </AppText>
      </View>
      <View style={styles.text}>
        <AppText variant="h3" numberOfLines={1}>
          {nome}
        </AppText>
        <AppText variant="small" color={colors.text.secondary} numberOfLines={1}>
          {meta}
        </AppText>
      </View>
      <ChevronRight size={20} strokeWidth={1.75} color={colors.text.secondary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: colors.bg.card,
  },
  badge: {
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
});
