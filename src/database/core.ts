import { MIGRATIONS } from './schema';

export type SqlValue = string | number | null;

/** O mínimo do expo-sqlite que usamos; os testes o implementam com node:sqlite. */
export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: SqlValue[]): Promise<unknown>;
  getAllAsync<T>(sql: string, params: SqlValue[]): Promise<T[]>;
}

export async function migrate(db: Db): Promise<void> {
  const [{ user_version }] = await db.getAllAsync<{ user_version: number }>('PRAGMA user_version', []);
  for (let v = user_version; v < MIGRATIONS.length; v++) {
    try {
      await db.execAsync(`BEGIN;\n${MIGRATIONS[v]}\nPRAGMA user_version = ${v + 1};\nCOMMIT;`);
    } catch (e) {
      await db.execAsync('ROLLBACK').catch(() => {});
      throw e;
    }
  }
}

// --- Conexão ativa e aviso de mudanças ---

let current: Db | null = null;
const listeners = new Set<() => void>();

export function setDb(db: Db): void {
  current = db;
  notifyChange();
}
export function getDb(): Db {
  if (!current) throw new Error('Banco de dados ainda não foi aberto.');
  return current;
}
export function onChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function notifyChange(): void {
  [...listeners].forEach((fn) => fn());
}
