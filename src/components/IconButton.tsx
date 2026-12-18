import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { colors, radius } from '@/theme';

import { PressableScale } from './PressableScale';

type Props = {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress?: () => void;
};

/** Botão circular de 44 em bg/card (fechar, voltar). */
export function IconButton({ icon: Icon, accessibilityLabel, onPress }: Props) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={styles.root}>
      <Icon size={20} strokeWidth={2} color={colors.text.primary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
  },
});
