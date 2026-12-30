import type {
  CalendarEvent, ConsumptionRecord, DateStr, Medication, OccurrenceRecord, Reminder, Task, TimeStr, Trip,
} from '@/types/models';
import { toLocalDate } from '@/utils/dates';
import { NO_RECURRENCE, occurrencesBetween } from './recurrence';

export type AgendaKind = 'reminder' | 'event' | 'medication' | 'task' | 'trip';
export type AgendaStatus = 'pending' | 'done' | 'missed' | 'cancelled';

export interface AgendaItem {
  key: string;
  kind: AgendaKind;
  refId: string;
  date: DateStr;
  time: TimeStr | null;
  title: string;
  subtitle: string;
  status: AgendaStatus;
  recurring: boolean;
  leadMinutes: number;
  /** Última edição do item de origem. */
  savedAt: string;
  /** Momento da confirmação, quando houver. */
  recordedAt: string | null;
}

export interface AgendaSource {
  reminders: Reminder[];
  events: CalendarEvent[];
  medications: Medication[];
  consumption: ConsumptionRecord[];
  occurrences: OccurrenceRecord[];
  tasks: Task[];
  trips: Trip[];
}

export const doseKey = (medicationId: string, date: DateStr, time: TimeStr) =>
  `medication:${medicationId}:${date}:${time}`;

export const doseLabel = (m: Medication) =>
  [m.amount, [m.dosage, m.unit].filter(Boolean).join(' ')].filter(Boolean).join(' · ');

/**
 * Fonte única do que acontece em cada dia. O Dashboard, a Agenda e o
 * planejador de notificações usam esta função, então nunca divergem.
 */
export function buildAgenda(src: AgendaSource, from: DateStr, to: DateStr): AgendaItem[] {
  const items: AgendaItem[] = [];
  const occ = new Map(src.occurrences.map((o) => [`${o.kind}:${o.ref_id}:${o.date}`, o]));
  const recorded = new Set(src.consumption.map((c) => doseKey(c.medication_id, c.date, c.time)));

  for (const r of src.reminders) {
    for (const date of occurrencesBetween(r.recurrence, r.date, from, to)) {
      const key = `reminder:${r.id}:${date}`;
      const rec = occ.get(key);
      items.push({
        key, kind: 'reminder', refId: r.id, date, time: r.time, title: r.title,
        subtitle: r.description, status: rec?.status ?? 'pending',
        recurring: r.recurrence.freq !== 'none', leadMinutes: r.lead_minutes, savedAt: r.updated_at,
        recordedAt: rec?.recorded_at ?? null,
      });
    }
  }

  for (const e of src.events) {
    for (const date of occurrencesBetween(e.recurrence, e.date, from, to)) {
      const key = `event:${e.id}:${date}`;
      const rec = occ.get(key);
      items.push({
        key, kind: 'event', refId: e.id, date, time: e.time, title: e.title,
        subtitle: e.location, status: rec?.status ?? 'pending',
        recurring: e.recurrence.freq !== 'none', leadMinutes: e.lead_minutes, savedAt: e.updated_at,
        recordedAt: rec?.recorded_at ?? null,
      });
    }
  }

  for (const m of src.medications) {
    const rule = m.recurrence.freq === 'none' ? { ...NO_RECURRENCE, freq: 'daily' as const } : m.recurrence;
    const last = m.end_date && m.end_date < to ? m.end_date : to;
    const dose = (date: DateStr, time: TimeStr, rec?: ConsumptionRecord) => items.push({
      key: doseKey(m.id, date, time), kind: 'medication', refId: m.id, date, time, title: m.name, subtitle: doseLabel(m),
      status: rec ? (rec.status === 'taken' ? 'done' : 'missed') : 'pending',
      recurring: true, leadMinutes: 0, savedAt: m.updated_at, recordedAt: rec?.recorded_at ?? null,
    });
    // O que foi registrado permanece, mesmo que horário ou período mudem depois:
    // sumir com uma dose tomada poderia levar a repeti-la.
    for (const c of src.consumption) {
      if (c.medication_id === m.id && c.date >= from && c.date <= to) dose(c.date, c.time, c);
    }
    for (const date of m.paused ? [] : occurrencesBetween(rule, m.start_date, from, last)) {
      for (const time of m.times) {
        if (recorded.has(doseKey(m.id, date, time))) continue;
        // Horário anterior ao cadastro não é dose esquecida: mostrá-lo como
        // atrasado poderia levar a uma dose a mais.
        if (toLocalDate(date, time) < new Date(m.created_at)) continue;
        dose(date, time);
      }
    }
  }

  for (const t of src.tasks) {
    if (!t.due_date || t.due_date < from || t.due_date > to) continue;
    items.push({
      key: `task:${t.id}`, kind: 'task', refId: t.id, date: t.due_date, time: t.due_time,
      title: t.title, subtitle: t.description, status: t.completed_at ? 'done' : 'pending',
      recurring: false, leadMinutes: 0, savedAt: t.updated_at, recordedAt: t.completed_at,
    });
  }

  for (const t of src.trips) {
    const start = t.start_date > from ? t.start_date : from;
    const end = t.end_date < to ? t.end_date : to;
    for (const date of occurrencesBetween({ freq: 'daily', interval: 1 }, start, start, end)) {
      items.push({
        key: `trip:${t.id}:${date}`, kind: 'trip', refId: t.id, date, time: null, title: t.name,
        subtitle: date === t.start_date ? 'Partida' : date === t.end_date ? 'Retorno' : t.destination,
        status: 'pending', recurring: false, leadMinutes: 0, savedAt: t.updated_at, recordedAt: null,
      });
    }
  }

  return items.sort(compareAgenda);
}

function compareAgenda(a: AgendaItem, b: AgendaItem): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.time !== b.time) {
    if (!a.time) return -1; // sem horário primeiro: valem para o dia todo
    if (!b.time) return 1;
    return a.time < b.time ? -1 : 1;
  }
  return a.title.localeCompare(b.title);
}

export function isLate(item: AgendaItem, today: DateStr, now: TimeStr): boolean {
  if (item.status !== 'pending' || item.kind === 'trip' || item.kind === 'event') return false;
  return item.date < today || (item.date === today && item.time !== null && item.time < now);
}

/** Tarefas e lembretes únicos que ficaram para trás em dias anteriores. */
export function overdueBefore(src: AgendaSource, today: DateStr): AgendaItem[] {
  return buildAgenda(
    {
      ...src, events: [], medications: [], trips: [],
      reminders: src.reminders.filter((r) => r.recurrence.freq === 'none'),
    },
    '1970-01-01', today,
  ).filter((i) => i.status === 'pending' && i.date < today);
}
