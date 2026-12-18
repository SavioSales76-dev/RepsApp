import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/fonts';

type Props = {
  title: string;
  frame: string;
  children?: ReactNode;
};

/** Provisório: marca a rota até a tela ser implementada a partir do frame do Figma. */
export function ScreenPlaceholder({ title, frame, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.detail}>Frame {frame} no Figma</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 16,
    gap: 8,
    backgroundColor: colors.bg.page,
  },
  title: {
    fontFamily: fontFamily.unboundedBold,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.2,
    color: colors.text.primary,
    includeFontPadding: false,
  },
  detail: {
    fontFamily: fontFamily.interRegular,
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.17,
    color: colors.text.secondary,
    includeFontPadding: false,
  },
});
