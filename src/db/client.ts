import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { openDatabaseAsync, openDatabaseSync } from 'expo-sqlite';
import { Platform } from 'react-native';

import * as schema from './schema';

export type Db = ExpoSQLiteDatabase<typeof schema>;

const NAME = 'reps.db';
const OPTIONS = { enableChangeListener: true };

/**
 * Conexão única do app, aberta por `openDb()` no início (DatabaseGate). Depois disso, leituras e
 * escritas são síncronas. O listener de mudanças alimenta as consultas ao vivo (useDbQuery).
 */
export let db: Db = null as unknown as Db;

export async function openDb() {
  if (db) return db;
  // No web o SQLite roda num worker: a API síncrona só funciona depois que ele carrega.
  await openDatabaseAsync(NAME, OPTIONS);
  const sqlite = openDatabaseSync(NAME, OPTIONS);
  if (Platform.OS !== 'web') sqlite.execSync('PRAGMA journal_mode = WAL;');
  sqlite.execSync('PRAGMA foreign_keys = ON;');
  db = drizzle(sqlite, { schema });
  return db;
}
