import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedKeyboard,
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
/** Puxar para cima além disso (ou rápido) expande até quase a tela toda; para baixo, recolhe. */
const RESIZE_DISTANCE = 50;
const RESIZE_VELOCITY = 500;
const resizeSpring = { damping: 40, stiffness: 380 };

/**
 * Folha flutuante usada como rota (modal transparente): margem 8, base em 8 + inset, raio 47,
 * puxador, título e fechar. Fundo escurece a 40%. Fecha pelo X, toque fora, arrasto para baixo
 * e botão voltar do Android, sempre com a animação de saída antes de voltar a rota.
 * Arrastar o topo para cima (ou tocar no puxador) expande até quase a tela toda. Com o teclado
 * aberto, a folha fica sempre acima dele; se não couber, encolhe e o conteúdo rola.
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
  const [expanded, setExpanded] = useState(false);
  const expandedSV = useSharedValue(false);
  // Troca de tamanho pedida: o próximo onLayout compensa o salto e anima até o lugar.
  const resizing = useSharedValue(false);
  const keyboard = useAnimatedKeyboard();

  // Entrada: só depois de medir a altura, para começar inteira abaixo da tela.
  const onLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    const previous = height;
    setHeight(h);
    if (resizing.value && previous > 0) {
      // A base fica no lugar e o topo salta; desloca pela diferença e anima de volta, para a
      // folha parecer crescer (ou encolher) a partir de onde o dedo soltou.
      resizing.value = false;
      offset.value = offset.value + (h - previous);
      offset.value = reduceMotion ? 0 : withSpring(0, resizeSpring);
      return;
    }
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

  const close = () => {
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
  };

  const setSize = (next: boolean) => {
    if (next === expandedSV.value) return;
    resizing.value = true;
    expandedSV.value = next;
    setExpanded(next);
  };

  // O botão voltar chama sempre a versão mais nova de close (ela depende da altura medida).
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  // Arrasto pelo topo (puxador e título). Mede pelo absoluteY: no web o translationY zera ao ativar.
  const drag = Gesture.Pan()
    .onBegin((e) => {
      touchY.value = e.absoluteY;
    })
    .onUpdate((e) => {
      if (closing.value) return;
      const dy = e.absoluteY - touchY.value;
      // Para baixo segue o dedo. Para cima resiste: menos quando ainda dá para expandir.
      offset.set(dy > 0 ? dy : dy / (expandedSV.value ? 6 : 3));
    })
    .onEnd((e) => {
      if (closing.value) return;
      const dy = offset.value;
      const up = dy < -RESIZE_DISTANCE / 3 || e.velocityY < -RESIZE_VELOCITY;
      const down = dy > RESIZE_DISTANCE || e.velocityY > RESIZE_VELOCITY;
      if (!expandedSV.value && up) {
        scheduleOnRN(setSize, true);
      } else if (expandedSV.value && down && dy < CLOSE_DISTANCE * 2 && e.velocityY < CLOSE_VELOCITY * 2) {
        scheduleOnRN(setSize, false);
      } else if (dy > CLOSE_DISTANCE || e.velocityY > CLOSE_VELOCITY) {
        scheduleOnRN(close);
      } else {
        // Volta com mola; o impulso do gesto pode dar um quique leve.
        offset.set(withSpring(0, { damping: 26, stiffness: 300, velocity: e.velocityY }));
      }
    });

  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.value }));
  // Espaço do teclado abaixo da folha (o inset da base já está no padding do quadro).
  const keyboardStyle = useAnimatedStyle(() => ({
    height: Math.max(0, keyboard.height.value - insets.bottom),
  }));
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
          style={[styles.sheet, expanded && styles.sheetExpanded, sheetStyle]}>
          <GestureDetector gesture={drag}>
            <View style={[styles.top, { gap }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={expanded ? 'Recolher folha' : 'Expandir folha'}
                hitSlop={{ top: 8, bottom: 8, left: 24, right: 24 }}
                onPress={() => setSize(!expanded)}>
                <View style={styles.grabber} />
              </Pressable>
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
        <Animated.View style={keyboardStyle} />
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
  sheetExpanded: {
    flexGrow: 1,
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
