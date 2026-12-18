import { Dumbbell, House, Plus, TrendingUp, Utensils, type LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { colors, motion, radius, shadow } from '@/theme';

import { PressableScale } from './PressableScale';
import { ScrollEdgeFade } from './ScrollEdgeFade';

export type TabName = 'index' | 'treinos' | 'refeicoes' | 'evolucao';

const tabs: { name: TabName; label: string; icon: LucideIcon }[] = [
  { name: 'index', label: 'Hoje', icon: House },
  { name: 'treinos', label: 'Treinos', icon: Dumbbell },
  { name: 'refeicoes', label: 'Refeições', icon: Utensils },
  { name: 'evolucao', label: 'Evolução', icon: TrendingUp },
];

/** Aba de 56 + espaço de 4: o passo do indicador. */
const TAB_WIDTH = 56;
const TAB_GAP = 4;

type Props = {
  active: TabName;
  bottomInset: number;
  onTabPress: (name: TabName) => void;
  onAddPress: () => void;
};

/**
 * Menu flutuante (Figma 19:204): cápsula preta com 4 abas + botão laranja de registrar.
 * Fica a `insets.bottom + 16` da base, sobre um degradê do bg/page.
 * O desfoque fica para o polimento; por ora o fundo é sólido.
 */
export function TabBar({ active, bottomInset, onTabPress, onAddPress }: Props) {
  // Fundo da aba ativa desliza até a nova (mola sem quique). Abre já no lugar, sem animar.
  const index = Math.max(
    0,
    tabs.findIndex((t) => t.name === active),
  );
  const x = useSharedValue(index * (TAB_WIDTH + TAB_GAP));
  useEffect(() => {
    x.value = withSpring(index * (TAB_WIDTH + TAB_GAP), motion.spring);
  }, [index, x]);
  const indicatorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <ScrollEdgeFade bottomInset={bottomInset} />

      <View pointerEvents="box-none" style={[styles.row, { bottom: bottomInset + 16 }]}>
        <View style={styles.bar} accessibilityRole="tablist">
          <Animated.View pointerEvents="none" style={[styles.indicator, indicatorStyle]} />
          {tabs.map(({ name, label, icon: Icon }) => {
            const selected = name === active;
            return (
              <PressableScale
                key={name}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected }}
                onPress={() => onTabPress(name)}
                style={styles.tab}>
                <Icon
                  size={24}
                  strokeWidth={selected ? 2 : 1.75}
                  color={selected ? colors.accent.default : colors.text.onInverseSecondary}
                />
              </PressableScale>
            );
          })}
        </View>

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Registrar"
          onPress={onAddPress}
          style={styles.add}>
          <Plus size={26} strokeWidth={2.25} color={colors.text.onAccent} />
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  bar: {
    flexDirection: 'row',
    gap: TAB_GAP,
    padding: 8,
    borderRadius: radius.bar,
    borderWidth: 1,
    borderColor: colors.border.hairlineInverse,
    backgroundColor: colors.bg.inverse,
    boxShadow: shadow.floating,
  },
  tab: {
    width: TAB_WIDTH,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  indicator: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: TAB_WIDTH,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.fill.inverseActive,
  },
  add: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.bar,
    borderWidth: 1,
    borderColor: colors.border.hairlineInverse,
    backgroundColor: colors.accent.default,
    boxShadow: shadow.floating,
  },
});
