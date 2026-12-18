import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { AppText } from './AppText';

type Props = {
  label: string;
  value: string;
  detail: string;
  /** 0 a 1 */
  progress: number;
};

/** Card de métrica diária. Barra em bg/inverse: o laranja fica reservado ao treino. */
export function MetricCard({ label, value, detail, progress }: Props) {
  const clamped = Math.min(1, Math.max(0, progress));
  return (
    <View
      style={styles.root}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`${label}: ${value}, ${detail}`}>
      <AppText variant="small" color={colors.text.secondary} numberOfLines={1}>
        {label}
      </AppText>
      <View style={styles.value}>
        <AppText variant="number24Bold" tabular numberOfLines={1}>
          {value}
        </AppText>
        <AppText variant="small" color={colors.text.secondary} numberOfLines={1}>
          {detail}
        </AppText>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${clamped * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minWidth: 0,
    gap: 12,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: colors.bg.card,
  },
  value: {
    gap: 2,
  },
  track: {
    height: 6,
    borderRadius: radius.full,
    overflow: 'hidden',
    backgroundColor: colors.bg.page,
  },
  fill: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.bg.inverse,
  },
});
