import type { TableName } from '@/types/models';

export type ColumnType = 'text' | 'int' | 'bool' | 'json';

/** Colunas próprias de cada tabela (os metadados são comuns a todas). */
export const COLUMNS: Record<TableName, Record<string, ColumnType>> = {
  categories: { name: 'text', color: 'text' },
  notes: { title: 'text', body: 'text', category_id: 'text', tags: 'json', favorite: 'bool', archived: 'bool' },
  tasks: {
    title: 'text', description: 'text', due_date: 'text', due_time: 'text', priority: 'text',
    category_id: 'text', tags: 'json', completed_at: 'text',
  },
  subtasks: { task_id: 'text', title: 'text', done: 'bool', position: 'int' },
  reminders: {
    title: 'text', description: 'text', date: 'text', time: 'text', recurrence: 'json',
    lead_minutes: 'int', priority: 'text', category_id: 'text', note_id: 'text', task_id: 'text',
    trip_id: 'text', event_id: 'text',
  },
  calendar_events: {
    title: 'text', description: 'text', date: 'text', time: 'text', duration_min: 'int',
    location: 'text', notes: 'text', recurrence: 'json', lead_minutes: 'int',
  },
  medications: {
    kind: 'text', name: 'text', dosage: 'text', unit: 'text', amount: 'text', times: 'json',
    recurrence: 'json', start_date: 'text', end_date: 'text', notes: 'text', paused: 'bool',
  },
  consumption_records: { medication_id: 'text', date: 'text', time: 'text', status: 'text', recorded_at: 'text' },
  occurrence_records: { kind: 'text', ref_id: 'text', date: 'text', status: 'text', recorded_at: 'text' },
  trips: { name: 'text', destination: 'text', start_date: 'text', end_date: 'text', lodging: 'text', notes: 'text' },
  trip_items: { trip_id: 'text', name: 'text', category: 'text', separated: 'bool', packed: 'bool', position: 'int' },
  shopping_lists: { name: 'text' },
  shopping_items: { list_id: 'text', name: 'text', quantity: 'text', bought: 'bool', position: 'int' },
};

export const TABLES = Object.keys(COLUMNS) as TableName[];

const NULLABLE = new Set([
  'category_id', 'due_date', 'due_time', 'completed_at', 'note_id', 'task_id', 'trip_id', 'event_id', 'end_date',
]);
// Obrigatórias mesmo com nome que em outra tabela é opcional.
const REQUIRED = new Set(['subtasks.task_id', 'trip_items.trip_id', 'trips.end_date']);
const nullable = (table: string, col: string) =>
  (NULLABLE.has(col) && !REQUIRED.has(`${table}.${col}`)) || (table === 'calendar_events' && col === 'time');

/**
 * `version` e `dirty` preparam a sincronização (Fase 2): `dirty` marca o que
 * ainda não foi enviado; `version` permite detectar edições simultâneas.
 */
const createTable = (table: TableName) => `
CREATE TABLE ${table} (
  id TEXT PRIMARY KEY NOT NULL,
  ${Object.entries(COLUMNS[table])
    .map(([c, t]) => `${c} ${t === 'int' || t === 'bool' ? 'INTEGER' : 'TEXT'}${nullable(table, c) ? '' : ' NOT NULL'}`)
    .join(',\n  ')},
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  dirty INTEGER NOT NULL DEFAULT 1
);`;

/**
 * Migrações locais, em ordem. Depois de publicadas não devem mudar: para
 * alterar uma tabela, acrescente um item com ALTER TABLE; para criar, um item com
 * a tabela nova, que também entra em ADDED_LATER. (São geradas de COLUMNS só
 * enquanto o app não foi publicado.)
 */
const ADDED_LATER: TableName[] = ['shopping_lists', 'shopping_items'];
export const MIGRATIONS: string[] = [
  `${TABLES.filter((t) => !ADDED_LATER.includes(t)).map(createTable).join('\n')}
CREATE INDEX idx_subtasks_task ON subtasks(task_id);
CREATE INDEX idx_trip_items_trip ON trip_items(trip_id);
CREATE INDEX idx_tasks_due ON tasks(due_date);
CREATE UNIQUE INDEX uq_consumption ON consumption_records(medication_id, date, time) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_occurrence ON occurrence_records(kind, ref_id, date) WHERE deleted_at IS NULL;
CREATE TABLE snoozes (
  id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL, ref_id TEXT NOT NULL,
  date TEXT NOT NULL, time TEXT, fire_at TEXT NOT NULL
);
CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);`,
  `${createTable('shopping_lists')}
${createTable('shopping_items')}
CREATE INDEX idx_shopping_items_list ON shopping_items(list_id);`,
];
