import type { LucideIcon } from 'lucide-react-native';
import { ChevronRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';
import { SHEET_ITEM_RADIUS } from './Sheet';

type Props = {
  icon: LucideIcon;
  title: string;
  detail: string;
  onPress: () => void;
};

/** Opção da folha Registrar (Figma 17:71): ícone em círculo de 48, título, detalhe e chevron. */
export function SheetOption({ icon: Icon, title, detail, onPress }: Props) {
  return (
    <PressableScale accessibilityRole="button" accessibilityHint={detail} onPress={onPress} style={styles.root}>
      <View style={styles.icon}>
        <Icon size={22} strokeWidth={1.75} color={colors.text.primary} />
      </View>
      <View style={styles.text}>
        <AppText variant="h3" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="small" color={colors.text.secondary} numberOfLines={1}>
          {detail}
        </AppText>
      </View>
      <ChevronRight size={20} strokeWidth={1.75} color={colors.text.secondary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: SHEET_ITEM_RADIUS,
    borderCurve: 'continuous',
    backgroundColor: colors.bg.page,
  },
  icon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
