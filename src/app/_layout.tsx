import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { UndoToast } from '@/components/UndoToast';
import { DatabaseGate } from '@/db/DatabaseGate';
import { colors } from '@/theme/colors';
import { fontAssets } from '@/theme/fonts';

SplashScreen.preventAutoHideAsync();

/** Folhas: modais transparentes. O botão voltar do Android já as fecha. */
const sheetOptions = {
  presentation: 'transparentModal',
  animation: 'fade',
  contentStyle: { backgroundColor: 'transparent' },
} as const;

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const ready = fontsLoaded || fontError != null;

  // A splash sai quando o banco termina as migrações e o seed.
  const hideSplash = useCallback(() => {
    SplashScreen.hideAsync();
  }, []);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <DatabaseGate onReady={hideSplash}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg.page },
            }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="perfil" />
            <Stack.Screen name="ficha/[id]" />
            <Stack.Screen name="treino/[sessaoId]/index" options={{ gestureEnabled: false }} />
            <Stack.Screen name="treino/[sessaoId]/concluido" options={{ gestureEnabled: false }} />
            {/* Folhas: modais transparentes. O botão voltar do Android já as fecha. */}
            <Stack.Screen
              name="registrar"
              options={{
                presentation: 'transparentModal',
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
            <Stack.Screen
              name="refeicao/nova"
              options={{
                presentation: 'transparentModal',
                animation: 'fade',
                contentStyle: { backgroundColor: 'transparent' },
              }}
            />
            <Stack.Screen name="meta/[campo]" options={sheetOptions} />
            <Stack.Screen name="ficha/editar" options={sheetOptions} />
            <Stack.Screen name="exercicio/[id]" options={sheetOptions} />
          </Stack>
          <UndoToast />
        </DatabaseGate>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
