import * as Haptics from 'expo-haptics';
import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { motion, radius } from '@/theme';

type Props<T> = {
  items: T[];
  keyOf: (item: T) => string;
  itemHeight: number;
  gap: number;
  renderItem: (item: T, index: number) => ReactNode;
  onMove: (from: number, to: number) => void;
};

/** Mola sem quique (damping alto). */
const spring = { damping: 40, stiffness: 400, mass: 1 };
const LONG_PRESS_MS = 300;

const selection = () => Haptics.selectionAsync();
const lift = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

/**
 * Lista com altura fixa por item, reordenável segurando e arrastando.
 * As posições vivem num shared value durante o gesto; ao soltar, `onMove` grava a nova ordem.
 */
export function SortableList<T>({ items, keyOf, itemHeight, gap, renderItem, onMove }: Props<T>) {
  const slot = itemHeight + gap;
  const positions = useSharedValue<Record<string, number>>({});

  // Sempre que a ordem vinda de fora muda, as posições acompanham.
  const order = items.map(keyOf).join('|');
  useEffect(() => {
    positions.value = Object.fromEntries(order.split('|').map((k, i) => [k, i]));
  }, [order, positions]);

  return (
    <View style={{ height: Math.max(0, items.length * slot - gap) }}>
      {items.map((item, i) => (
        <SortableItem
          key={keyOf(item)}
          id={keyOf(item)}
          initialIndex={i}
          count={items.length}
          slot={slot}
          height={itemHeight}
          positions={positions}
          onMove={onMove}>
          {renderItem(item, i)}
        </SortableItem>
      ))}
    </View>
  );
}

type ItemProps = {
  id: string;
  initialIndex: number;
  count: number;
  slot: number;
  height: number;
  positions: SharedValue<Record<string, number>>;
  onMove: (from: number, to: number) => void;
  children: ReactNode;
};

function SortableItem({ id, initialIndex, count, slot, height, positions, onMove, children }: ItemProps) {
  const y = useSharedValue(initialIndex * slot);
  const active = useSharedValue(false);
  const lifted = useSharedValue(0);
  const startY = useSharedValue(0);
  const touchY = useSharedValue(0);
  const startIndex = useSharedValue(initialIndex);

  // Itens parados deslizam para o novo lugar quando outro passa por eles.
  useAnimatedReaction(
    () => positions.value[id],
    (index, prev) => {
      if (index == null || index === prev || active.value) return;
      y.value = withSpring(index * slot, spring);
    },
  );

  const pan = Gesture.Pan()
    .activateAfterLongPress(LONG_PRESS_MS)
    .onBegin((e) => {
      // Mede a partir do toque, não da ativação: no web a translação começa do zero ao ativar.
      touchY.value = e.absoluteY;
    })
    .onStart(() => {
      active.value = true;
      startY.value = y.value;
      startIndex.value = positions.value[id] ?? 0;
      lifted.value = withTiming(1, { duration: 160, easing: motion.easeOut });
      scheduleOnRN(lift);
    })
    .onUpdate((e) => {
      const maxY = (count - 1) * slot;
      y.value = Math.min(maxY, Math.max(0, startY.value + e.absoluteY - touchY.value));
      const to = Math.round(y.value / slot);
      const from = positions.value[id];
      if (to === from) return;
      const next: Record<string, number> = {};
      for (const key of Object.keys(positions.value)) {
        const p = positions.value[key];
        if (key === id) next[key] = to;
        else if (from < to && p > from && p <= to) next[key] = p - 1;
        else if (from > to && p < from && p >= to) next[key] = p + 1;
        else next[key] = p;
      }
      positions.value = next;
      scheduleOnRN(selection);
    })
    .onFinalize(() => {
      if (!active.value) return;
      const to = positions.value[id] ?? 0;
      y.value = withSpring(to * slot, spring, () => {
        active.value = false;
      });
      lifted.value = withTiming(0, { duration: 120, easing: motion.easeOut });
      if (to !== startIndex.value) scheduleOnRN(onMove, startIndex.value, to);
    });

  const style = useAnimatedStyle(() => ({
    zIndex: active.value ? 10 : 0,
    transform: [{ translateY: y.value }, { scale: 1 + lifted.value * 0.03 }],
    boxShadow: `0px ${8 * lifted.value}px ${24 * lifted.value}px rgba(0,0,0,${0.12 * lifted.value})`,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessibilityHint="Segure e arraste para reordenar"
        style={[{ position: 'absolute', left: 0, right: 0, top: 0, height, borderRadius: radius.inner }, style]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}
