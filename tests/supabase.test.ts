import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { COLUMNS, TABLES } from '@/database/schema';

// Imita o mínimo do ambiente Supabase para exercitar a migração e o RLS reais.
const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';
let db: PGlite;

async function as<T>(user: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec(`select set_config('request.uid', '${user ?? ''}', false); set role ${user ? 'authenticated' : 'anon'};`);
  try { return await fn(); } finally { await db.exec('reset role'); }
}
const uuid = (n: number) => `10000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;`);
  for (const f of readdirSync('supabase/migrations').sort()) {
    await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  }
  await db.exec(`insert into auth.users values ('${A}', '{"name":"Ana"}'), ('${B}', '{}')`);
}, 60_000);

describe('Supabase', () => {
  it('tem as mesmas tabelas e colunas do banco local, todas com RLS', async () => {
    const { rows } = await db.query<{ t: string; c: string }>(
      `select table_name t, column_name c from information_schema.columns where table_schema = 'public'`);
    for (const t of TABLES) {
      const cols = rows.filter((r) => r.t === t).map((r) => r.c);
      expect(cols, t).toEqual(expect.arrayContaining([...Object.keys(COLUMNS[t]), 'user_id', 'version', 'deleted_at']));
    }
    const off = await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`);
    expect(off.rows).toEqual([]);
  });

  it('cria o perfil com a conta', async () => {
    const r = await as(A, () => db.query<{ name: string }>('select name from profiles'));
    expect(r.rows).toEqual([{ name: 'Ana' }]);
  });

  it('isola os dados entre usuários', async () => {
    await as(A, () => db.exec(`insert into tasks (id, title) values ('${uuid(1)}', 'segredo')`));
    const seen = await as(B, () => db.query('select * from tasks'));
    expect(seen.rows).toHaveLength(0);
    const changed = await as(B, () => db.query(`update tasks set title = 'x' where id = '${uuid(1)}' returning id`));
    expect(changed.rows).toHaveLength(0);
    await expect(as(B, () => db.exec(`insert into tasks (id, title, user_id) values ('${uuid(2)}', 'x', '${A}')`)))
      .rejects.toThrow(/row-level security/);
    await expect(as(B, () => db.exec(`insert into subtasks (id, title, task_id) values ('${uuid(3)}', 'x', '${uuid(1)}')`)))
      .rejects.toThrow(/foreign key/);
  });

  it('nega tudo a visitantes', async () => {
    await expect(as(null, () => db.query('select * from tasks'))).rejects.toThrow(/permission denied/);
    await expect(as(null, () => db.query('select delete_account()'))).rejects.toThrow(/permission denied/);
  });

  it('excluir a conta apaga só os dados do próprio usuário', async () => {
    await as(B, () => db.exec(`insert into tasks (id, title) values ('${uuid(4)}', 'de B')`));
    await as(A, () => db.query('select delete_account()'));
    const r = await db.query<{ title: string }>('select title from tasks');
    expect(r.rows).toEqual([{ title: 'de B' }]);
    expect((await db.query('select id from auth.users')).rows).toEqual([{ id: B }]);
  });
});
