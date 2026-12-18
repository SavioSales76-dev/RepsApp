import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

/** Grande 56 solto na tela; Médio 52 dentro de card 46/p20; Pequeno 48 em alertas. */
const heights = { grande: 56, medio: 52, pequeno: 48 } as const;

type Props = {
  label: string;
  onPress?: () => void;
  tamanho?: keyof typeof heights;
  iconeEsquerda?: LucideIcon;
  iconeDireita?: LucideIcon;
  style?: StyleProp<ViewStyle>;
};

export function ButtonPrimary({ label, onPress, tamanho = 'grande', iconeEsquerda: Left, iconeDireita: Right, style }: Props) {
  return (
    <PressableScale accessibilityRole="button" onPress={onPress} style={[styles.root, { height: heights[tamanho] }, style]}>
      {Left && <Left size={20} strokeWidth={1.75} color={colors.text.onAccent} />}
      <AppText variant="h3" color={colors.text.onAccent} numberOfLines={1}>
        {label}
      </AppText>
      {Right && <Right size={20} strokeWidth={1.75} color={colors.text.onAccent} />}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    borderRadius: radius.full,
    backgroundColor: colors.accent.strong,
  },
});
