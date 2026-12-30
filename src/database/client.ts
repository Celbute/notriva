import * as SQLite from 'expo-sqlite';
import { migrate, setDb, type Db } from './core';
import { TABLES } from './schema';

/**
 * Cada conta tem seu próprio arquivo; sem conta, usa-se o do visitante.
 * Assim, quem entra no mesmo aparelho com outra conta nunca vê dados alheios.
 */
const fileFor = (userId: string | null) => (userId ? `notriva-${userId}.db` : 'notriva.db');

let open: { file: string; handle: SQLite.SQLiteDatabase } | null = null;

const wrap = (h: SQLite.SQLiteDatabase): Db => ({
  execAsync: (sql) => h.execAsync(sql),
  runAsync: (sql, params) => h.runAsync(sql, params),
  getAllAsync: (sql, params) => h.getAllAsync(sql, params),
});

async function isEmpty(db: Db): Promise<boolean> {
  const sql = `SELECT ${TABLES.map((t) => `EXISTS(SELECT 1 FROM ${t})`).join(' OR ')} AS used`;
  return (await db.getAllAsync<{ used: number }>(sql, []))[0].used === 0;
}

let queue: Promise<unknown> = Promise.resolve();

export function openDatabaseFor(userId: string | null): Promise<void> {
  const run = queue.then(() => switchTo(userId));
  queue = run.catch(() => {});
  return run;
}

async function switchTo(userId: string | null): Promise<void> {
  const file = fileFor(userId);
  if (open?.file === file) return;

  const handle = await SQLite.openDatabaseAsync(file);
  await handle.execAsync('PRAGMA journal_mode = WAL;');
  await migrate(wrap(handle));

  const previous = open;
  const guestFile = fileFor(null);
  // Primeiro acesso: o que foi criado sem conta passa para a conta.
  const adopt =
    userId !== null && previous?.file === guestFile &&
    (await isEmpty(wrap(handle))) && !(await isEmpty(wrap(previous.handle)));
  if (adopt) {
    await SQLite.backupDatabaseAsync({ sourceDatabase: previous.handle, destDatabase: handle });
  }

  open = { file, handle };
  setDb(wrap(handle));

  if (previous) {
    // Consultas em andamento terminam antes do fechamento.
    await new Promise((r) => setTimeout(r, 300));
    await previous.handle.closeAsync();
    if (adopt) await SQLite.deleteDatabaseAsync(guestFile);
  }
}

/** Apaga deste aparelho os dados de uma conta excluída. */
export async function destroyDatabaseOf(userId: string): Promise<void> {
  await openDatabaseFor(null);
  await SQLite.deleteDatabaseAsync(fileFor(userId));
}
