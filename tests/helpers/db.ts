import { DatabaseSync } from 'node:sqlite';
import { migrate, setDb, type Db } from '@/database/core';

export function memoryDb(): Db {
  const raw = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql) => raw.exec(sql),
    runAsync: async (sql, params) => raw.prepare(sql).run(...params),
    getAllAsync: async <T,>(sql: string, params: (string | number | null)[]) =>
      raw.prepare(sql).all(...params).map((r) => ({ ...r })) as T[],
  };
}
export async function freshDb(): Promise<Db> {
  const db = memoryDb();
  await migrate(db);
  setDb(db);
  return db;
}
