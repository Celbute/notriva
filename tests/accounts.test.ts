import { DatabaseSync } from 'node:sqlite';
import { beforeEach, expect, it, vi } from 'vitest';

// Imita os arquivos do expo-sqlite com bancos node:sqlite em memória.
const files = vi.hoisted(() => new Map<string, unknown>());
vi.mock('expo-sqlite', () => ({
  openDatabaseAsync: async (file: string) => {
    if (!files.has(file)) files.set(file, new DatabaseSync(':memory:'));
    const raw = files.get(file) as DatabaseSync;
    return {
      raw,
      execAsync: async (sql: string) => raw.exec(sql),
      runAsync: async (sql: string, p: string[]) => raw.prepare(sql).run(...p),
      getAllAsync: async (sql: string, p: string[]) => raw.prepare(sql).all(...p),
      closeAsync: async () => {},
    };
  },
  backupDatabaseAsync: async ({ sourceDatabase: s, destDatabase: d }: Record<string, { raw: DatabaseSync }>) => {
    const tables = s.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[];
    for (const { name } of tables) {
      d.raw.exec(`DELETE FROM ${name}`);
      for (const row of s.raw.prepare(`SELECT * FROM ${name}`).all()) {
        const v = Object.values(row);
        d.raw.prepare(`INSERT INTO ${name} VALUES (${v.map(() => '?').join()})`).run(...v);
      }
    }
  },
  deleteDatabaseAsync: async (file: string) => { files.delete(file); },
}));

const note = (title: string) => ({ title, body: '', category_id: null, tags: [], favorite: false, archived: false });

beforeEach(() => { files.clear(); vi.resetModules(); });

async function load() {
  const client = await import('@/database/client');
  const repo = await import('@/repositories');
  return { ...client, repo, titles: async () => (await repo.listActive('notes')).map((n) => n.title) };
}

it('a conta adota os dados do visitante; outra conta não os vê; nada se perde ao sair', async () => {
  const { openDatabaseFor, repo, titles } = await load();
  await openDatabaseFor(null);
  await repo.insert('notes', note('criada sem conta'));

  await openDatabaseFor('ana');
  expect(await titles()).toEqual(['criada sem conta']);

  await openDatabaseFor(null);
  expect(await titles()).toEqual([]);

  await openDatabaseFor('bia');
  expect(await titles()).toEqual([]);

  await openDatabaseFor('ana');
  expect(await titles()).toEqual(['criada sem conta']);
});

it('não mistura dados do visitante em conta que já tem dados', async () => {
  const { openDatabaseFor, repo, titles } = await load();
  await openDatabaseFor('ana');
  await repo.insert('notes', note('da Ana'));
  await openDatabaseFor(null);
  await repo.insert('notes', note('do visitante'));
  await openDatabaseFor('ana');
  expect(await titles()).toEqual(['da Ana']);
  await openDatabaseFor(null);
  expect(await titles()).toEqual(['do visitante']);
});

it('excluir a conta apaga só o banco dela', async () => {
  const { openDatabaseFor, destroyDatabaseOf, repo, titles } = await load();
  await openDatabaseFor('ana');
  await repo.insert('notes', note('da Ana'));
  await destroyDatabaseOf('ana');
  expect(await titles()).toEqual([]);
  expect([...files.keys()]).toEqual(['notriva.db']);
});
