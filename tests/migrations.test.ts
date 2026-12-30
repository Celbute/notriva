import { expect, it } from 'vitest';
import { migrate } from '@/database/core';
import { MIGRATIONS } from '@/database/schema';
import { memoryDb } from './helpers/db';

it('quem já usava a versão 1 ganha as compras sem perder dados', async () => {
  const db = memoryDb();
  expect(MIGRATIONS[0]).not.toContain('shopping');
  await db.execAsync(`${MIGRATIONS[0]}\nPRAGMA user_version = 1;`);
  await db.runAsync("INSERT INTO categories (id, name, color, created_at, updated_at) VALUES ('c', 'Casa', '#000000', '', '')", []);
  await migrate(db);
  expect(await db.getAllAsync('SELECT name FROM categories', [])).toEqual([{ name: 'Casa' }]);
  expect(await db.getAllAsync('SELECT * FROM shopping_items', [])).toEqual([]);
  expect(await db.getAllAsync('PRAGMA user_version', [])).toEqual([{ user_version: MIGRATIONS.length }]);
});
