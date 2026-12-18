import { router } from 'expo-router';
import { Tabs } from 'expo-router/tabs';

import { TabBar, type TabName } from '@/components/TabBar';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={({ state, navigateToTab, insets }) => {
        const active = state.routes[state.index]?.name as TabName;
        return (
          <TabBar
            active={active}
            bottomInset={insets.bottom}
            onTabPress={(name) => {
              const route = state.routes.find((r) => r.name === name);
              if (route && name !== active) navigateToTab(route.key);
            }}
            onAddPress={() => router.push('/registrar')}
          />
        );
      }}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg.page } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="treinos" />
      <Tabs.Screen name="refeicoes" />
      <Tabs.Screen name="evolucao" />
    </Tabs>
  );
}
