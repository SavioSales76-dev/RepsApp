import { GripVertical } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  ordem: number;
  nome: string;
  detalhe: string;
  /** Tocar abre a edição (segurar continua reordenando). */
  onPress?: () => void;
};

/** Altura fixa: a lista reordenável calcula as posições por ela. */
export const EXERCISE_ROW_HEIGHT = 76;

/** Exercício dentro da ficha (Figma 29:427). Arrastar reordena (ver SortableList). */
export function ExerciseRow({ ordem, nome, detalhe, onPress }: Props) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${nome}, ${detalhe}`}
      accessibilityHint="Editar exercício"
      onPress={onPress}
      style={styles.root}>
      <View style={styles.index}>
        <AppText variant="label" tabular>
          {ordem}
        </AppText>
      </View>
      <View style={styles.text}>
        <AppText variant="h3" numberOfLines={1}>
          {nome}
        </AppText>
        <AppText variant="small" color={colors.text.secondary} numberOfLines={1} tabular>
          {detalhe}
        </AppText>
      </View>
      <View style={styles.handle} accessibilityElementsHidden importantForAccessibility="no">
        <GripVertical size={20} strokeWidth={1.75} color={colors.text.primary} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    height: EXERCISE_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingLeft: 16,
    paddingRight: 12,
    borderRadius: radius.inner,
    backgroundColor: colors.bg.card,
  },
  index: {
    width: 36,
    height: 36,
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
  handle: {
    width: 32,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
