import type { DateStr, Snooze } from '@/types/models';
import { addDays, toDateStr, toLocalDate, toTimeStr } from '@/utils/dates';
import { buildAgenda, type AgendaItem, type AgendaSource } from './agenda';

export type NotifiableKind = 'reminder' | 'event' | 'medication' | 'task';

export interface NotificationPreferences {
  enabled: Record<NotifiableKind, boolean>;
  /** Esconde nome e dose na tela bloqueada. */
  hideHealthDetails: boolean;
}

export interface PlannedNotification {
  /** Muda se horário ou texto mudar; é o que evita duplicatas e sobras. */
  id: string;
  fireAt: Date;
  title: string;
  body: string;
  kind: NotifiableKind | 'refresh';
  refId: string;
  date: DateStr;
  time: string | null;
}

/** Só olha mais longe quando o período anterior não preenche o limite do sistema. */
const HORIZONS = [60, 400, 1830];
/** Aumente ao mudar som ou canal, para refazer o que o sistema já tem agendado. */
const DELIVERY_VERSION = 2;

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

function content(item: AgendaItem, prefs: NotificationPreferences) {
  if (item.kind === 'medication') {
    return prefs.hideHealthDetails
      ? { title: 'Lembrete de saúde', body: 'Você tem um item programado para agora.' }
      : { title: item.title, body: item.subtitle ? `Programado: ${item.subtitle}` : 'Programado para agora' };
  }
  const when = item.time && item.leadMinutes > 0 ? `Às ${item.time}` : '';
  return { title: item.title, body: [when, item.subtitle].filter(Boolean).join(' · ') };
}

/**
 * Calcula as próximas notificações, da mais próxima para a mais distante, até
 * `limit` (o iOS guarda no máximo 64). Se não couberem todas, a última vaga
 * vira um aviso para abrir o app, que então reprograma as seguintes.
 */
export function planNotifications(
  src: AgendaSource,
  snoozes: Snooze[],
  prefs: NotificationPreferences,
  now: Date,
  limit: number,
): PlannedNotification[] {
  let plan: PlannedNotification[] = [];
  for (const days of HORIZONS) {
    plan = planWithin(days, src, snoozes, prefs, now);
    if (plan.length > limit) break;
  }
  if (plan.length <= limit) return plan;

  const kept = plan.slice(0, limit - 1);
  const last = plan[limit - 1];
  kept.push({
    id: `refresh|${DELIVERY_VERSION}|${last.fireAt.getTime()}`, fireAt: last.fireAt,
    title: 'Abra o NOTRIVA para continuar recebendo lembretes',
    body: 'Há itens programados que dependem de uma atualização rápida.',
    kind: 'refresh', refId: '', date: toDateStr(last.fireAt), time: toTimeStr(last.fireAt),
  });
  return kept;
}

function planWithin(
  days: number, src: AgendaSource, snoozes: Snooze[], prefs: NotificationPreferences, now: Date,
): PlannedNotification[] {
  const today = toDateStr(now);
  const agenda = buildAgenda({ ...src, trips: [] }, addDays(today, -1), addDays(today, days));
  const pending = agenda.filter(
    (i) => i.status === 'pending' && i.kind !== 'trip' && prefs.enabled[i.kind as NotifiableKind],
  );

  const make = (item: AgendaItem, fireAt: Date, prefix: string): PlannedNotification => {
    const { title, body } = content(item, prefs);
    return {
      id: `${prefix}|${item.key}|${hash(`${DELIVERY_VERSION}|${fireAt.getTime()}|${title}|${body}`)}`,
      fireAt, title, body, kind: item.kind as NotifiableKind, refId: item.refId,
      date: item.date, time: item.time,
    };
  };

  const planned: PlannedNotification[] = [];
  for (const item of pending) {
    if (!item.time) continue;
    const due = toLocalDate(item.date, item.time);
    const at = new Date(due);
    at.setMinutes(at.getMinutes() - item.leadMinutes);
    if (at > now) planned.push(make(item, at, 'plan'));
    // Salvo quando a antecedência já tinha passado: avisa na hora, em vez de nunca.
    else if (due > now && new Date(item.savedAt) > at) planned.push(make({ ...item, leadMinutes: 0 }, due, 'plan'));
  }

  // Um adiamento só vale enquanto a ocorrência continuar pendente.
  for (const s of snoozes) {
    const fireAt = new Date(s.fire_at);
    const item = pending.find(
      (i) => i.kind === s.kind && i.refId === s.ref_id && i.date === s.date && i.time === s.time,
    );
    if (item && fireAt > now) planned.push(make({ ...item, leadMinutes: 0 }, fireAt, 'snooze'));
  }

  return planned.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
}

/** Compara o que o sistema tem agendado com o plano. */
export function diffPlan(scheduledIds: string[], plan: PlannedNotification[]) {
  const wanted = new Set(plan.map((p) => p.id));
  const existing = new Set(scheduledIds);
  return {
    cancel: scheduledIds.filter((id) => !wanted.has(id)),
    schedule: plan.filter((p) => !existing.has(p.id)),
  };
}
