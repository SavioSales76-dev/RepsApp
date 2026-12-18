import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { colors, motion, radius } from '@/theme';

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

  // A barra desliza quando o valor muda (registrou uma refeição); ao abrir, já está no lugar.
  // Desloca uma barra inteira em vez de escalar, para as pontas arredondadas não distorcerem.
  const trackWidth = useSharedValue(0);
  const fill = useSharedValue(clamped);
  useEffect(() => {
    fill.value = withSpring(clamped, motion.spring);
  }, [clamped, fill]);
  const fillStyle = useAnimatedStyle(() => ({
    // Até medir o trilho, a barra cheia apareceria por um quadro.
    opacity: trackWidth.value > 0 ? 1 : 0,
    transform: [{ translateX: -(1 - fill.value) * trackWidth.value }],
  }));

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
      <View
        style={styles.track}
        onLayout={(e) => {
          trackWidth.value = e.nativeEvent.layout.width;
        }}>
        <Animated.View style={[styles.fill, fillStyle]} />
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
    width: '100%',
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.bg.inverse,
  },
});
