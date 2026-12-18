import { Dumbbell, House, Plus, TrendingUp, Utensils, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius, shadow } from '@/theme';

import { PressableScale } from './PressableScale';
import { ScrollEdgeFade } from './ScrollEdgeFade';

export type TabName = 'index' | 'treinos' | 'refeicoes' | 'evolucao';

const tabs: { name: TabName; label: string; icon: LucideIcon }[] = [
  { name: 'index', label: 'Hoje', icon: House },
  { name: 'treinos', label: 'Treinos', icon: Dumbbell },
  { name: 'refeicoes', label: 'Refeições', icon: Utensils },
  { name: 'evolucao', label: 'Evolução', icon: TrendingUp },
];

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
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <ScrollEdgeFade bottomInset={bottomInset} />

      <View pointerEvents="box-none" style={[styles.row, { bottom: bottomInset + 16 }]}>
        <View style={styles.bar} accessibilityRole="tablist">
          {tabs.map(({ name, label, icon: Icon }) => {
            const selected = name === active;
            return (
              <PressableScale
                key={name}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected }}
                onPress={() => onTabPress(name)}
                style={[styles.tab, selected && styles.tabActive]}>
                <Icon
                  size={24}
                  strokeWidth={selected ? 2 : 1.75}
                  color={selected ? colors.accent.default : colors.text.onInverseSecondary}
                />
              </PressableScale>
            );
          })}
        </View>

        <PressableScale accessibilityRole="button" accessibilityLabel="Registrar" onPress={onAddPress} style={styles.add}>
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
    gap: 4,
    padding: 8,
    borderRadius: radius.bar,
    borderWidth: 1,
    borderColor: colors.border.hairlineInverse,
    backgroundColor: colors.bg.inverse,
    boxShadow: shadow.floating,
  },
  tab: {
    width: 56,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  tabActive: {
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
