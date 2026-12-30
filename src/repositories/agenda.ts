import { getDb, notifyChange } from '@/database/core';
import type { AgendaItem, AgendaSource } from '@/domain/agenda';
import type { ConsumptionStatus, OccurrenceStatus, Snooze } from '@/types/models';
import { findById, insert, listActive, removeWhere, update, type Input } from './base';

export async function loadAgendaSource(): Promise<AgendaSource> {
  const [reminders, events, medications, consumption, occurrences, tasks, trips] = await Promise.all([
    listActive('reminders'), listActive('calendar_events'), listActive('medications'),
    listActive('consumption_records'), listActive('occurrence_records'), listActive('tasks'),
    listActive('trips'),
  ]);
  return { reminders, events, medications, consumption, occurrences, tasks, trips };
}

// Trocar um registro são dois passos (remove e insere). Em fila, dois toques
// rápidos não se intercalam.
let queue: Promise<unknown> = Promise.resolve();
function serial(fn: () => Promise<void>): Promise<void> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

export const recordDose = (medicationId: string, date: string, time: string, status: ConsumptionStatus | null) =>
  serial(() => writeDose(medicationId, date, time, status));
export const recordOccurrence = (
  kind: 'reminder' | 'event', refId: string, date: string, status: OccurrenceStatus | null,
) => serial(() => writeOccurrence(kind, refId, date, status));

async function writeDose(
  medicationId: string, date: string, time: string, status: ConsumptionStatus | null,
): Promise<void> {
  await removeWhere('consumption_records', 'medication_id = ? AND date = ? AND time = ?', [medicationId, date, time]);
  if (status) {
    await insert('consumption_records', {
      medication_id: medicationId, date, time, status, recorded_at: new Date().toISOString(),
    });
  }
}

async function writeOccurrence(
  kind: 'reminder' | 'event', refId: string, date: string, status: OccurrenceStatus | null,
): Promise<void> {
  await removeWhere('occurrence_records', 'kind = ? AND ref_id = ? AND date = ?', [kind, refId, date]);
  if (status) {
    await insert('occurrence_records', { kind, ref_id: refId, date, status, recorded_at: new Date().toISOString() });
  }
}

/**
 * Salva um lembrete ou compromisso. Se um item único foi remarcado, ele volta a
 * ficar pendente: a conclusão era do horário antigo e silenciaria o novo aviso.
 */
export async function saveScheduled<T extends 'reminders' | 'calendar_events'>(table: T, id: string, data: Input<T>): Promise<void> {
  const before = await findById(table, id);
  if (before && data.recurrence.freq === 'none' && (before.date !== data.date || before.time !== data.time)) {
    await removeWhere('occurrence_records', 'kind = ? AND ref_id = ?', [table === 'reminders' ? 'reminder' : 'event', id]);
  }
  await update(table, id, data);
}

type Target = Pick<AgendaItem, 'kind' | 'refId' | 'date' | 'time'>;

/** Conclui (ou reabre) um item, qualquer que seja o módulo de origem. */
export async function setDone(item: Target, done: boolean): Promise<void> {
  switch (item.kind) {
    case 'medication':
      if (item.time) await recordDose(item.refId, item.date, item.time, done ? 'taken' : null);
      return;
    case 'reminder':
    case 'event':
      return recordOccurrence(item.kind, item.refId, item.date, done ? 'done' : null);
    case 'task':
      return update('tasks', item.refId, { completed_at: done ? new Date().toISOString() : null });
    case 'trip':
      return;
  }
}

export async function snooze(item: Omit<Snooze, 'id' | 'fire_at'>, minutes: number): Promise<void> {
  const fireAt = new Date(Date.now() + minutes * 60_000).toISOString();
  await getDb().runAsync(
    'INSERT OR REPLACE INTO snoozes (id, kind, ref_id, date, time, fire_at) VALUES (?, ?, ?, ?, ?, ?)',
    [`${item.kind}:${item.ref_id}:${item.date}:${item.time ?? ''}`, item.kind, item.ref_id, item.date, item.time, fireAt],
  );
  notifyChange();
}

export async function loadSnoozes(now: Date): Promise<Snooze[]> {
  await getDb().runAsync('DELETE FROM snoozes WHERE fire_at <= ?', [now.toISOString()]);
  return getDb().getAllAsync<Snooze>('SELECT * FROM snoozes', []);
}
