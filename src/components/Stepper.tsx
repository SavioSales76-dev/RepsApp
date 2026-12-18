import * as Haptics from 'expo-haptics';
import { Minus, Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius, tracking } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  label: string;
  value: string;
  unit: string;
  onDecrease: () => void;
  onIncrease: () => void;
};

/**
 * Tamanho do número para caber no bloco (~120 pt de largura num aparelho de 375):
 * até 3 caracteres em 40, "62,5" em 32, "102,5" em 26.
 */
function fitNumber(value: string) {
  const size = value.length <= 3 ? 40 : value.length === 4 ? 32 : 26;
  return size === 40 ? undefined : { fontSize: size, lineHeight: 44, letterSpacing: tracking(-3, size) };
}

/**
 * Bloco de valor com − e + dentro do card da série (raio 40, padding 16):
 * bloco raio 24 com padding 12 → controle raio 12.
 */
export function Stepper({ label, value, unit, onDecrease, onIncrease }: Props) {
  const tap = (fn: () => void) => () => {
    Haptics.selectionAsync();
    fn();
  };

  return (
    <View style={styles.root}>
      <View style={styles.value}>
        <AppText variant="small" color={colors.text.onInverseSecondary}>
          {label}
        </AppText>
        <View style={styles.number}>
          <AppText
            variant="number40Black"
            color={colors.text.onInverse}
            tabular
            numberOfLines={1}
            style={fitNumber(value)}>
            {value}
          </AppText>
          <AppText variant="small" color={colors.text.onInverseSecondary}>
            {unit}
          </AppText>
        </View>
      </View>

      <View style={styles.control}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Diminuir ${label.toLowerCase()}`}
          onPress={tap(onDecrease)}
          style={styles.half}>
          <Minus size={20} strokeWidth={2.25} color={colors.text.onInverse} />
        </PressableScale>
        <View style={styles.divider} />
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Aumentar ${label.toLowerCase()}`}
          onPress={tap(onIncrease)}
          style={styles.half}>
          <Plus size={20} strokeWidth={2.25} color={colors.text.onInverse} />
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minWidth: 0,
    gap: 12,
    paddingTop: 16,
    paddingBottom: 12,
    paddingHorizontal: 12,
    borderRadius: radius.inner,
    backgroundColor: colors.fill.inverseSubtle,
  },
  value: {
    gap: 4,
    paddingLeft: 4,
  },
  number: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  control: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.control,
    overflow: 'hidden',
    backgroundColor: colors.fill.inverseMuted,
  },
  half: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    width: 1,
    height: 20,
    backgroundColor: colors.fill.inverseSubtle,
  },
});
