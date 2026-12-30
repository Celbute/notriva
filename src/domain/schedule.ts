import type { DateStr, Recurrence, TimeStr } from '@/types/models';
import { addDays, toLocalDate, weekday } from '@/utils/dates';
import { NO_RECURRENCE, occurrencesBetween } from './recurrence';

export interface Now { today: DateStr; time: TimeStr }
type Message = string | false;

/** Primeira data em que a regra acontece, ou nulo se ela nunca acontece. */
export function firstOccurrence(rule: Recurrence, start: DateStr): DateStr | null {
  if (rule.freq === 'none') return start;
  // Só a semanal pode não cair no próprio início; o ciclo seguinte sempre cai.
  const cycle = rule.freq === 'weekly' ? 7 * Math.max(1, rule.interval || 1) + 7 : 0;
  return occurrencesBetween(rule, start, start, addDays(start, cycle))[0] ?? null;
}

/** O término não pode vir antes do início nem deixar a série vazia. */
export function endError(rule: Recurrence, start: DateStr): Message {
  if (rule.freq === 'none' || !rule.until) return false;
  if (rule.until < start) return 'O término precisa ser no dia do início ou depois.';
  return !firstOccurrence(rule, start) && 'Nenhum dos dias escolhidos cai entre o início e o término.';
}

/** Diz se ainda há algum horário por vir. */
export function hasUpcoming(rule: Recurrence, start: DateStr, times: TimeStr[], now: Now): boolean {
  const ahead = (d: DateStr) => d > now.today || (d === now.today && times.some((t) => t > now.time));
  if (rule.freq === 'none') return ahead(start);
  if (!rule.until) return true;
  return occurrencesBetween(rule, start, start > now.today ? start : now.today, rule.until).some(ahead);
}

/** Com esta antecedência, o aviso já deveria ter tocado, mas o horário ainda não chegou. */
export function leadPassed(rule: Recurrence, start: DateStr, time: TimeStr, lead: number, now: Now): boolean {
  const first = firstOccurrence(rule, start);
  if (!first || lead <= 0) return false;
  const left = (toLocalDate(first, time).getTime() - toLocalDate(now.today, now.time).getTime()) / 60_000;
  return left > 0 && left <= lead;
}

/** Semanal só no dia da data escolhida: ao mudar a data, o dia da semana acompanha. */
export function moveStart(rule: Recurrence, from: DateStr, to: DateStr): Recurrence {
  const only = rule.freq === 'weekly' && rule.weekdays?.length === 1 && rule.weekdays[0] === weekday(from);
  return only ? { ...rule, weekdays: [weekday(to)] } : rule;
}

/** Remove sobras de opções que não valem para a frequência escolhida. */
export function cleanRecurrence(rule: Recurrence): Recurrence {
  if (rule.freq === 'none') return NO_RECURRENCE;
  const { weekdays, ...rest } = rule;
  return { ...rest, interval: Math.max(1, Math.floor(rule.interval || 1)), ...(rule.freq === 'weekly' && weekdays?.length && { weekdays }) };
}
