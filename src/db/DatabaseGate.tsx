import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors } from '@/theme';

import migrations from '../../drizzle/migrations';
import { openDb } from './client';
import { closeOrphanSessions } from './actions';
import { seedIfEmpty } from './seed';

type Props = {
  children: ReactNode;
  /** Chamado quando o banco está pronto (ou falhou), para esconder a splash. */
  onReady: () => void;
};

/** Abre o banco, roda as migrações e o seed antes de mostrar o app. */
export function DatabaseGate({ children, onReady }: Props) {
  const [state, setState] = useState<'loading' | 'ready' | Error>('loading');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const db = await openDb();
      await migrate(db, migrations);
      seedIfEmpty(db);
      closeOrphanSessions();
    })().then(
      () => !cancelled && setState('ready'),
      (e: unknown) => !cancelled && setState(e instanceof Error ? e : new Error(String(e))),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (state !== 'loading') onReady();
  }, [state, onReady]);

  if (state instanceof Error) {
    return (
      <View style={styles.error}>
        <AppText variant="h3">Não foi possível abrir os dados</AppText>
        <AppText variant="small" color={colors.text.secondary}>
          {state.message}
        </AppText>
      </View>
    );
  }
  if (state === 'loading') return null;
  return children;
}

const styles = StyleSheet.create({
  error: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 8,
    backgroundColor: colors.bg.page,
  },
});
