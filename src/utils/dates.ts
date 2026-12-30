import type { DateStr, TimeStr } from '@/types/models';

/**
 * Datas são guardadas como texto local ("AAAA-MM-DD", "HH:MM"). Assim um
 * lembrete das 8h continua às 8h se o fuso mudar ou entrar o horário de verão.
 */
const LOCALE = 'pt-BR';
const pad = (n: number) => String(n).padStart(2, '0');

export const toDateStr = (d: Date): DateStr =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTimeStr = (d: Date): TimeStr => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function parts(date: DateStr): [year: number, month: number, day: number] {
  const [y, m, d] = date.split('-').map(Number);
  return [y, m, d];
}

export function toLocalDate(date: DateStr, time: TimeStr = '00:00'): Date {
  const [y, m, d] = parts(date);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, min);
}

/** Número de dias desde 1970 em UTC: aritmética imune ao horário de verão. */
export function dayNumber(date: DateStr): number {
  const [y, m, d] = parts(date);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}
export const fromDayNumber = (n: number): DateStr =>
  new Date(n * 86_400_000).toISOString().slice(0, 10);

export const addDays = (date: DateStr, n: number): DateStr => fromDayNumber(dayNumber(date) + n);
export const diffDays = (from: DateStr, to: DateStr): number => dayNumber(to) - dayNumber(from);
/** 0 = domingo. */
export const weekday = (date: DateStr): number => (dayNumber(date) + 4) % 7;
export const daysInMonth = (y: number, m: number): number =>
  new Date(Date.UTC(y, m, 0)).getUTCDate();

export function addMonths(date: DateStr, n: number): DateStr {
  const [y, m, d] = parts(date);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${pad(nm)}-${pad(Math.min(d, daysInMonth(ny, nm)))}`;
}

export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = parts(s);
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
}
export const isValidTime = (s: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

/** Completa o que foi digitado: "8" vira 08:00; "830" e "8:30", 08:30. */
export function normalizeTime(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (raw.includes(':')) {
    const [h, m = ''] = raw.split(':');
    return `${h.padStart(2, '0')}:${m.padEnd(2, '0')}`;
  }
  if (digits.length > 4) return raw; // dígitos demais: a validação aponta, em vez de cortar
  if (digits.length <= 2) return `${digits.padStart(2, '0')}:00`;
  const d = digits.padStart(4, '0');
  return `${d.slice(0, 2)}:${d.slice(2, 4)}`;
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fmt = (date: DateStr, o: Intl.DateTimeFormatOptions) =>
  toLocalDate(date, '12:00').toLocaleDateString(LOCALE, o);

export const formatLong = (d: DateStr) =>
  capitalize(fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }));
export const formatShort = (d: DateStr) => fmt(d, { day: '2-digit', month: '2-digit', year: 'numeric' });
export const formatMonth = (d: DateStr) => capitalize(fmt(d, { month: 'long', year: 'numeric' }));

export function formatRelative(date: DateStr, today: DateStr): string {
  const diff = diffDays(today, date);
  if (diff === 0) return 'Hoje';
  if (diff === 1) return 'Amanhã';
  if (diff === -1) return 'Ontem';
  return diff > 1 && diff < 7 ? capitalize(fmt(date, { weekday: 'long' })) : formatShort(date);
}

export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
