import { getDb, notifyChange, type SqlValue } from '@/database/core';
import { COLUMNS } from '@/database/schema';
import type { Meta, TableName, TableRows } from '@/types/models';
import { newId } from '@/utils/id';

export type Input<T extends TableName> = Omit<TableRows[T], keyof Meta>;

function encode(table: TableName, col: string, value: unknown): SqlValue {
  const type = COLUMNS[table][col];
  if (!type) throw new Error(`Coluna desconhecida: ${table}.${col}`);
  if (value === null || value === undefined) return null;
  if (type === 'json') return JSON.stringify(value);
  if (type === 'bool') return value ? 1 : 0;
  return value as SqlValue;
}

function decode<T extends TableName>(table: T, row: Record<string, unknown>): TableRows[T] {
  const out: Record<string, unknown> = { ...row };
  for (const [col, type] of Object.entries(COLUMNS[table])) {
    if (type === 'json') out[col] = JSON.parse(row[col] as string);
    if (type === 'bool') out[col] = row[col] === 1;
  }
  return out as unknown as TableRows[T];
}

export async function select<T extends TableName>(
  table: T, where = '1 = 1', params: SqlValue[] = [], order = 'created_at',
): Promise<TableRows[T][]> {
  const rows = await getDb().getAllAsync<Record<string, unknown>>(
    `SELECT * FROM ${table} WHERE ${where} ORDER BY ${order}`, params,
  );
  return rows.map((r) => decode(table, r));
}

export const listActive = <T extends TableName>(table: T, order?: string) =>
  select(table, 'deleted_at IS NULL', [], order);

export async function findById<T extends TableName>(table: T, id: string): Promise<TableRows[T] | null> {
  return (await select(table, 'id = ?', [id]))[0] ?? null;
}

export async function insert<T extends TableName>(table: T, data: Input<T>): Promise<string> {
  const id = newId();
  const now = new Date().toISOString();
  const cols = Object.keys(data);
  const values = cols.map((c) => encode(table, c, (data as Record<string, unknown>)[c]));
  await getDb().runAsync(
    `INSERT INTO ${table} (id, created_at, updated_at${cols.map((c) => `, ${c}`).join('')})
     VALUES (?, ?, ?${', ?'.repeat(cols.length)})`,
    [id, now, now, ...values],
  );
  notifyChange();
  return id;
}

export async function update<T extends TableName>(
  table: T, id: string, patch: Partial<Input<T>>,
): Promise<void> {
  const cols = Object.keys(patch);
  if (!cols.length) return;
  const values = cols.map((c) => encode(table, c, (patch as Record<string, unknown>)[c]));
  await getDb().runAsync(
    `UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(', ')},
     updated_at = ?, version = version + 1, dirty = 1 WHERE id = ?`,
    [...values, new Date().toISOString(), id],
  );
  notifyChange();
}

async function setDeleted(table: TableName, where: string, params: SqlValue[], deletedAt: string | null) {
  await getDb().runAsync(
    `UPDATE ${table} SET deleted_at = ?, updated_at = ?, version = version + 1, dirty = 1 WHERE ${where}`,
    [deletedAt, new Date().toISOString(), ...params],
  );
}

/** Exclusão lógica: a sincronização precisa saber o que foi apagado. */
export async function removeWhere(table: TableName, where: string, params: SqlValue[]): Promise<void> {
  await setDeleted(table, `deleted_at IS NULL AND ${where}`, params, new Date().toISOString());
  notifyChange();
}
export const remove = (table: TableName, id: string) => removeWhere(table, 'id = ?', [id]);

export async function restore(table: TableName, id: string): Promise<void> {
  await setDeleted(table, 'id = ?', [id], null);
  notifyChange();
}
