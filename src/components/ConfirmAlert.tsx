import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useEffect, useState } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, motion, radius } from '@/theme';

import { AppText } from './AppText';
import { ButtonPrimary } from './ButtonPrimary';
import { PressableScale } from './PressableScale';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  primaryLabel: string;
  secondaryLabel: string;
  onPrimary: () => void;
  onSecondary: () => void;
  /** Botão voltar do Android e toque fora. */
  onDismiss: () => void;
};

/**
 * Alerta centralizado (Figma 30:737). Raio 44, padding 20 → botões com raio 24.
 * O Modal fecha com o botão voltar do Android.
 */
export function ConfirmAlert({
  visible,
  title,
  message,
  primaryLabel,
  secondaryLabel,
  onPrimary,
  onSecondary,
  onDismiss,
}: Props) {
  // Entrada: de 0.95 com opacidade, ease-out em 240 ms. Saída mais rápida (160 ms), e o Modal
  // só desmonta quando ela termina. Com "reduzir movimento", só o fade.
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);

  // Abrir monta na hora; fechar espera a saída terminar.
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      progress.value = withTiming(1, { duration: 240, easing: motion.easeOut });
    } else {
      progress.value = withTiming(0, { duration: motion.exitMs, easing: motion.easeOut }, (finished) => {
        if (finished) scheduleOnRN(setMounted, false);
      });
    }
  }, [visible, progress]);

  const dimStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: reduceMotion ? 1 : 0.95 + 0.05 * progress.value }],
  }));

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onDismiss}>
      <Animated.View style={[styles.dim, dimStyle]} pointerEvents={visible ? 'auto' : 'none'}>
        <Pressable accessibilityLabel="Fechar" onPress={onDismiss} style={StyleSheet.absoluteFill} />
        <Animated.View style={[styles.card, cardStyle]} accessibilityViewIsModal>
          <View style={styles.text}>
            <AppText variant="h3" style={styles.center}>
              {title}
            </AppText>
            <AppText variant="small" color={colors.text.secondary} style={styles.center}>
              {message}
            </AppText>
          </View>
          <View style={styles.actions}>
            <ButtonPrimary label={primaryLabel} tamanho="pequeno" onPress={onPrimary} />
            <PressableScale accessibilityRole="button" onPress={onSecondary} style={styles.secondary}>
              <AppText variant="h3">{secondaryLabel}</AppText>
            </PressableScale>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 46,
    backgroundColor: colors.fill.scrim,
  },
  card: {
    width: '100%',
    maxWidth: 310,
    gap: 16,
    paddingTop: 24,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderRadius: radius.alert,
    backgroundColor: colors.bg.card,
    boxShadow: '0px 16px 48px rgba(0,0,0,0.2)',
  },
  text: {
    gap: 6,
    paddingHorizontal: 4,
  },
  center: {
    textAlign: 'center',
  },
  actions: {
    gap: 8,
  },
  secondary: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.inner,
    backgroundColor: colors.bg.page,
  },
});
