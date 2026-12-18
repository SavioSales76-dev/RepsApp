import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion } from '@/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

/**
 * Pressionar: escala 0.97 (entra em 100 ms, volta em 160 ms). Sem ripple do Android.
 * O estilo vai direto no Pressable, então flex e tamanho funcionam como num View.
 */
export function PressableScale({ style, children, onPressIn, onPressOut, ...rest }: Props) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      {...rest}
      style={[style, animated]}
      onPressIn={(e) => {
        scale.value = withTiming(motion.pressScale, { duration: motion.pressInMs, easing: motion.easeOut });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withTiming(1, { duration: motion.pressOutMs, easing: motion.easeOut });
        onPressOut?.(e);
      }}>
      {children}
    </AnimatedPressable>
  );
}
