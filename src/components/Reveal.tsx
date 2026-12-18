import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme';

type Props = {
  children: ReactNode;
  /** Atraso em ms, para coreografar grupos (30–80 ms entre itens). */
  delay?: number;
  /** De onde vem: 'up' sobe 8 pt e assenta; 'scale' cresce de 0.95. */
  from?: 'up' | 'scale';
  /** `false` monta já no lugar, sem animar (ex.: o que já estava na tela). */
  animate?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Entrada de conteúdo: opacidade + deslocamento curto com ease-out forte. Anima só ao montar;
 * para animar de novo, troque a `key`. Com "reduzir movimento", vira só um fade.
 * Shared values em vez de Keyframe: no web o Keyframe às vezes não aplica.
 */
export function Reveal({ children, delay = 0, from = 'up', animate = true, style }: Props) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(animate ? 0 : 1);

  useEffect(() => {
    if (!animate) return;
    progress.value = withDelay(delay, withTiming(1, { duration: motion.enterMs, easing: motion.easeOut }));
  }, [animate, delay, progress]);

  const animated = useAnimatedStyle(() => {
    const p = progress.value;
    if (reduceMotion) return { opacity: p };
    return {
      opacity: p,
      transform: from === 'scale' ? [{ scale: 0.95 + 0.05 * p }] : [{ translateY: (1 - p) * motion.enterOffset }],
    };
  });

  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
