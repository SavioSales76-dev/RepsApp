import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors, motion, radius } from '@/theme';

type Props = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
};

const WIDTH = 51;
const HEIGHT = 31;
const THUMB = 27;
const INSET = 2;

/** Chave liga/desliga 51 × 31 (Figma 28:560). Ligada em accent/default; desligada no trilho. */
export function Switch({ value, onValueChange, accessibilityLabel }: Props) {
  const on = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    on.value = withTiming(value ? 1 : 0, { duration: 200, easing: motion.easeOut });
  }, [value, on]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], [colors.fill.track, colors.accent.default]),
  }));
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: on.value * (WIDTH - THUMB - INSET * 2) }],
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value }}
      hitSlop={{ top: 7, bottom: 7, left: 4, right: 4 }}
      onPress={() => onValueChange(!value)}>
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.thumb, thumb]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: WIDTH,
    height: HEIGHT,
    padding: INSET,
    borderRadius: radius.full,
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
    boxShadow: '0px 3px 8px rgba(0,0,0,0.15), 0px 1px 1px rgba(0,0,0,0.16)',
  },
});
