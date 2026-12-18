import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useToast } from '@/stores/toastStore';
import { colors, motion, radius, space } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

/** Tempo na tela antes de sumir sozinho. */
const VISIBLE_MS = 5000;
/** Menu flutuante (64) + folga, para o aviso ficar acima dele e dos botões da base. */
const ABOVE_BAR = 16 + 64 + 12;

/**
 * Aviso curto na base da tela ("Refeição apagada · Desfazer"). Fica acima do menu flutuante,
 * entra subindo 8 com fade e sai mais rápido. Montado uma vez no layout raiz.
 */
export function UndoToast() {
  const toast = useToast((s) => s.toast);
  const hide = useToast((s) => s.hide);
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);

  // Guarda o último aviso para o texto continuar visível durante a saída.
  const [shown, setShown] = useState(toast);
  if (toast && toast !== shown) setShown(toast);

  useEffect(() => {
    if (toast) {
      progress.value = withTiming(1, { duration: motion.enterMs, easing: motion.easeOut });
      const timer = setTimeout(hide, VISIBLE_MS);
      return () => clearTimeout(timer);
    }
    progress.value = withTiming(0, { duration: motion.exitMs, easing: motion.easeOut }, (finished) => {
      if (finished) scheduleOnRN(setShown, null);
    });
  }, [toast, hide, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: reduceMotion ? 0 : (1 - progress.value) * motion.enterOffset }],
  }));

  if (!shown) return null;

  const undo = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    shown.onUndo?.();
    hide();
  };

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + ABOVE_BAR }]}>
      <Animated.View
        style={[styles.toast, style]}
        pointerEvents={toast ? 'auto' : 'none'}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite">
        <AppText variant="label" color={colors.text.onInverse} numberOfLines={1} style={styles.message}>
          {shown.message}
        </AppText>
        {shown.onUndo && (
          <PressableScale accessibilityRole="button" hitSlop={4} onPress={undo} style={styles.undo}>
            <AppText variant="label" color={colors.accent.default}>
              Desfazer
            </AppText>
          </PressableScale>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: space.screen,
    right: space.screen,
    alignItems: 'center',
  },
  // Altura 52 e padding 6: o botão de 40 dentro fica com raio concêntrico (pílula).
  toast: {
    minHeight: 52,
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 20,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.bg.inverse,
  },
  message: {
    flexShrink: 1,
    paddingVertical: 10,
    paddingRight: 8,
  },
  undo: {
    height: 40,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: radius.full,
    backgroundColor: colors.fill.inverseMuted,
  },
});
