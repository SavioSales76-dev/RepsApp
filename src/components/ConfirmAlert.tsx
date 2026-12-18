import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, Keyframe } from 'react-native-reanimated';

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

const enter = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.95 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: motion.easeOut },
}).duration(240);

/**
 * Alerta centralizado (Figma 30:737). Raio 44, padding 20 → botões com raio 24.
 * O Modal fecha com o botão voltar do Android.
 */
export function ConfirmAlert({ visible, title, message, primaryLabel, secondaryLabel, onPrimary, onSecondary, onDismiss }: Props) {
  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onDismiss}>
      <Animated.View entering={FadeIn.duration(200)} style={styles.dim}>
        <Pressable accessibilityLabel="Fechar" onPress={onDismiss} style={StyleSheet.absoluteFill} />
        <Animated.View entering={enter} style={styles.card} accessibilityViewIsModal>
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
