import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { colors, radius } from '@/theme';

type Props = {
  done: number;
  total: number;
  /** Fundo onde a barra fica: muda a cor do trilho. */
  surface?: 'inverse' | 'light';
};

/** Mola sem quique (amortecimento crítico). */
const fillSpring = { damping: 26, stiffness: 260, mass: 1 };

function Segment({ filled, trackColor }: { filled: boolean; trackColor: string }) {
  const progress = useSharedValue(filled ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(filled ? 1 : 0, fillSpring);
  }, [filled, progress]);

  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.value }] }));

  return (
    <View style={[styles.segment, { backgroundColor: trackColor }]}>
      <Animated.View style={[styles.fill, fillStyle]} />
    </View>
  );
}

/** Barra segmentada: um segmento por série. O segmento preenche com mola ao registrar. */
export function SetProgress({ done, total, surface = 'inverse' }: Props) {
  const trackColor = surface === 'inverse' ? colors.fill.inverseTrack : colors.fill.track;
  return (
    <View style={styles.root} accessible accessibilityLabel={`${done} de ${total} séries feitas`}>
      {Array.from({ length: total }, (_, i) => (
        <Segment key={i} filled={i < done} trackColor={trackColor} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  segment: {
    flex: 1,
    minWidth: 1,
    height: 6,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderRadius: radius.full,
    backgroundColor: colors.accent.default,
    transformOrigin: 'left',
  },
});
