import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, innerRadius, motion, radius } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  title: string;
  /** Espaço entre os blocos da folha (20 no Registrar, 18 na Nova refeição). */
  gap?: number;
  children: ReactNode;
};

const MARGIN = 8;
const PADDING = 24;
const ENTER_MS = 380;
const EXIT_MS = 240;
/** Arrastar além disso (ou rápido) fecha. */
const CLOSE_DISTANCE = 120;
const CLOSE_VELOCITY = 800;

/**
 * Folha flutuante usada como rota (modal transparente): margem 8, base em 8 + inset, raio 47,
 * puxador, título e fechar. Fundo escurece a 40%. Fecha pelo X, toque fora, arrasto para baixo
 * e botão voltar do Android, sempre com a animação de saída antes de voltar a rota.
 */
export function Sheet({ title, gap = 20, children }: Props) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [height, setHeight] = useState(0);

  const dim = useSharedValue(0);
  // Antes de medir, fica fora da tela para não piscar na posição final.
  const offset = useSharedValue(reduceMotion ? 0 : 2000);
  const opacity = useSharedValue(reduceMotion ? 0 : 1);
  const shown = useSharedValue(false);
  const closing = useSharedValue(false);
  const touchY = useSharedValue(0);

  // Entrada: só depois de medir a altura, para começar inteira abaixo da tela.
  const onLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    setHeight(h);
    if (shown.value) return;
    shown.value = true;
    dim.value = withTiming(1, { duration: ENTER_MS, easing: motion.easeOut });
    if (reduceMotion) {
      opacity.value = withTiming(1, { duration: 200, easing: motion.easeOut });
    } else {
      offset.value = h + MARGIN + insets.bottom;
      offset.value = withTiming(0, { duration: ENTER_MS, easing: motion.easeOut });
    }
  };

  const close = useCallback(() => {
    if (closing.value) return;
    closing.value = true;
    const done = () => (router.canGoBack() ? router.back() : router.replace('/'));
    dim.value = withTiming(0, { duration: EXIT_MS, easing: motion.easeOut });
    if (reduceMotion) {
      opacity.value = withTiming(0, { duration: 160, easing: motion.easeOut }, () => scheduleOnRN(done));
    } else {
      offset.value = withTiming(height + MARGIN + insets.bottom, { duration: EXIT_MS, easing: motion.easeOut }, () =>
        scheduleOnRN(done),
      );
    }
  }, [closing, dim, opacity, offset, height, insets.bottom, reduceMotion]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  // Arrasto pelo topo (puxador e título). Mede pelo absoluteY: no web o translationY zera ao ativar.
  const drag = Gesture.Pan()
    .onBegin((e) => {
      touchY.value = e.absoluteY;
    })
    .onUpdate((e) => {
      if (closing.value) return;
      const dy = e.absoluteY - touchY.value;
      // Para cima resiste (borracha); para baixo segue o dedo.
      offset.value = dy > 0 ? dy : dy / 6;
    })
    .onEnd((e) => {
      if (closing.value) return;
      if (offset.value > CLOSE_DISTANCE || e.velocityY > CLOSE_VELOCITY) {
        scheduleOnRN(close);
      } else {
        // Volta com mola; o impulso do gesto pode dar um quique leve.
        offset.value = withSpring(0, { damping: 26, stiffness: 300, velocity: e.velocityY });
      }
    });

  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.value }));
  const sheetStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: offset.value }],
  }));

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, dimStyle]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={close} style={StyleSheet.absoluteFill} />
      </Animated.View>

      <View
        pointerEvents="box-none"
        style={[styles.frame, { paddingTop: insets.top + MARGIN, paddingBottom: insets.bottom + MARGIN }]}>
        <Animated.View
          accessibilityViewIsModal
          onLayout={onLayout}
          style={[styles.sheet, sheetStyle]}>
          <GestureDetector gesture={drag}>
            <View style={[styles.top, { gap }]}>
              <View style={styles.grabber} />
              <View style={styles.header}>
                <AppText variant="h2" accessibilityRole="header">
                  {title}
                </AppText>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel="Fechar"
                  hitSlop={4}
                  onPress={close}
                  style={styles.close}>
                  <X size={18} strokeWidth={2} color={colors.text.primary} />
                </PressableScale>
              </View>
            </View>
          </GestureDetector>

          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={styles.scroll}
            contentContainerStyle={[styles.body, { gap, paddingTop: gap }]}>
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </View>
  );
}

/** Raio de um item dentro da folha: 47 − 24 = 23. */
export const SHEET_ITEM_RADIUS = innerRadius(radius.sheet, PADDING);

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  dim: {
    backgroundColor: colors.fill.scrim,
  },
  frame: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: MARGIN,
  },
  sheet: {
    flexShrink: 1,
    paddingTop: 8,
    borderRadius: radius.sheet,
    borderCurve: 'continuous',
    backgroundColor: colors.bg.card,
    boxShadow: '0px -4px 40px rgba(0,0,0,0.2)',
    overflow: 'hidden',
  },
  top: {
    alignItems: 'center',
    paddingHorizontal: PADDING,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.fill.grabber,
  },
  header: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  close: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.page,
  },
  scroll: {
    flexGrow: 0,
  },
  body: {
    paddingHorizontal: PADDING,
    paddingBottom: PADDING,
  },
});
