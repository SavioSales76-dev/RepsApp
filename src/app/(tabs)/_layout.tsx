import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/fonts';

const labels: Record<string, string> = {
  index: 'Hoje',
  treinos: 'Treinos',
  refeicoes: 'Refeições',
  evolucao: 'Evolução',
};

/** Provisória. A TabBar definitiva (Figma 19:204) entra no passo 3. */
function TemporaryTabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { bottom: insets.bottom + 16 }]}>
      {state.routes.map((route, index) => {
        const active = state.index === index;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => navigateToTab(route.key)}
            style={[styles.tab, active && styles.tabActive]}>
            <Text style={[styles.label, { color: active ? colors.accent.default : colors.text.onInverseSecondary }]}>
              {labels[route.name] ?? route.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TemporaryTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg.page } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="treinos" />
      <Tabs.Screen name="refeicoes" />
      <Tabs.Screen name="evolucao" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 64,
    padding: 8,
    borderRadius: 32,
    flexDirection: 'row',
    gap: 4,
    backgroundColor: colors.bg.inverse,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  tabActive: {
    backgroundColor: colors.fill.inverseActive,
  },
  label: {
    fontFamily: fontFamily.interSemiBold,
    fontSize: 13,
    includeFontPadding: false,
  },
});
