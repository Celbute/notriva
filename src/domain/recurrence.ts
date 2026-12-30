import type { DateStr, Recurrence } from '@/types/models';
import { addDays, addMonths, dayNumber, daysInMonth, diffDays, formatShort, parts, weekday, WEEKDAYS_SHORT } from '@/utils/dates';

export const NO_RECURRENCE: Recurrence = { freq: 'none', interval: 1 };

/**
 * Diz se a regra, iniciada em `start`, ocorre em `date`.
 * Dia 29/30/31 em mês mais curto cai no último dia do mês, para que o usuário
 * não perca o lembrete.
 */
export function occursOn(rule: Recurrence, start: DateStr, date: DateStr): boolean {
  if (date < start) return false;
  if (rule.freq === 'none') return date === start;
  if (rule.until && date > rule.until) return false;
  const interval = Math.max(1, Math.floor(rule.interval || 1));

  switch (rule.freq) {
    case 'daily':
      return diffDays(start, date) % interval === 0;
    case 'weekly': {
      const days = rule.weekdays?.length ? rule.weekdays : [weekday(start)];
      if (!days.includes(weekday(date))) return false;
      // Semanas contadas de domingo a sábado, a partir da semana de início.
      const week = (d: DateStr) => (dayNumber(d) - weekday(d)) / 7;
      return (week(date) - week(start)) % interval === 0;
    }
    case 'monthly':
    case 'yearly': {
      const [sy, sm, sd] = parts(start);
      const [y, m, d] = parts(date);
      if (d !== Math.min(sd, daysInMonth(y, m))) return false;
      const months = (y - sy) * 12 + (m - sm);
      return months % (rule.freq === 'yearly' ? interval * 12 : interval) === 0;
    }
  }
}

export function occurrencesBetween(
  rule: Recurrence,
  start: DateStr,
  from: DateStr,
  to: DateStr,
): DateStr[] {
  if (rule.freq === 'none') return start >= from && start <= to ? [start] : [];
  const last = rule.until && rule.until < to ? rule.until : to;
  const out: DateStr[] = [];
  const interval = Math.max(1, Math.floor(rule.interval || 1));

  // Mensal e anual saltam de ocorrência em ocorrência: percorrer anos dia a dia
  // travaria a tela com muitos aniversários. `addMonths` já trata dias 29 a 31.
  if (rule.freq === 'monthly' || rule.freq === 'yearly') {
    const step = rule.freq === 'yearly' ? interval * 12 : interval;
    const [sy, sm] = parts(start);
    const [fy, fm] = parts(from > start ? from : start);
    for (let k = Math.floor(((fy - sy) * 12 + fm - sm) / step); ; k++) {
      const d = addMonths(start, k * step);
      if (d > last) return out;
      if (d >= from && d >= start) out.push(d);
    }
  }
  for (let d = from > start ? from : start; d <= last; d = addDays(d, 1)) {
    if (occursOn(rule, start, d)) out.push(d);
  }
  return out;
}

const UNITS: Record<Exclude<Recurrence['freq'], 'none'>, [string, string, string]> = {
  daily: ['Todos os dias', 'dias', 'A cada'],
  weekly: ['Toda semana', 'semanas', 'A cada'],
  monthly: ['Todo mês', 'meses', 'A cada'],
  yearly: ['Todo ano', 'anos', 'A cada'],
};

export function describeRecurrence(rule: Recurrence): string {
  if (rule.freq === 'none') return 'Não se repete';
  const [single, plural, every] = UNITS[rule.freq];
  let text = rule.interval > 1 ? `${every} ${rule.interval} ${plural}` : single;
  if (rule.freq === 'weekly' && rule.weekdays?.length) {
    text += `: ${[...rule.weekdays].sort().map((d) => WEEKDAYS_SHORT[d].toLowerCase()).join(', ')}`;
  }
  return rule.until ? `${text}, até ${formatShort(rule.until)}` : text;
}
