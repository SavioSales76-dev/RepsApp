import { addDatabaseChangeListener } from 'expo-sqlite';
import { useMemo, useSyncExternalStore } from 'react';

/**
 * Consulta ao vivo: roda a leitura (síncrona, sem tela de carregando) e roda de novo quando
 * alguma das tabelas lidas muda. Diferente do useLiveQuery do Drizzle, vale para consultas
 * que juntam várias tabelas (ficha + exercícios, sessão + séries).
 */

export type TableName =
  | 'workout_plans'
  | 'exercises'
  | 'plan_exercises'
  | 'workout_sessions'
  | 'set_logs'
  | 'meals'
  | 'frequent_meals'
  | 'settings';

const versions = new Map<string, number>();
const listeners = new Set<() => void>();
let subscription: { remove: () => void } | null = null;

function ensureSubscribed() {
  if (subscription) return;
  subscription = addDatabaseChangeListener(({ tableName }) => {
    versions.set(tableName, (versions.get(tableName) ?? 0) + 1);
    listeners.forEach((l) => l());
  });
}

function subscribe(listener: () => void) {
  ensureSubscribed();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDbQuery<T>(read: () => T, tables: TableName[], deps: unknown[] = []): T {
  const version = useSyncExternalStore(subscribe, () => tables.map((t) => versions.get(t) ?? 0).join(':'));
  // Lê de novo só quando uma tabela muda ou um parâmetro (deps) muda.
  const key = `${tables.join(',')}|${version}|${JSON.stringify(deps)}`;
  // `read` muda a cada render; o que importa para reler está todo na chave.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => read(), [key]);
}
