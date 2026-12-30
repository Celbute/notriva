import { describe, expect, it } from 'vitest';
import { cleanRecurrence, endError, firstOccurrence, hasUpcoming, leadPassed, moveStart } from '@/domain/schedule';
import type { Recurrence } from '@/types/models';
import { normalizeTime, isValidTime } from '@/utils/dates';

const once: Recurrence = { freq: 'none', interval: 1 };
const daily = (until?: string): Recurrence => ({ freq: 'daily', interval: 1, until });
const weekly = (weekdays: number[], until?: string, interval = 1): Recurrence => ({ freq: 'weekly', interval, weekdays, until });
const now = { today: '2027-01-06', time: '10:00' }; // quarta

describe('início e término', () => {
  it('término antes do início é erro; no mesmo dia, não', () => {
    expect(endError(daily('2027-01-05'), '2027-01-06')).toMatch('início');
    expect(endError(daily('2027-01-06'), '2027-01-06')).toBe(false);
    expect(endError(daily('2026-12-31'), '2027-01-01')).toMatch('início');
    expect(endError(daily(), '2027-01-06')).toBe(false);
  });
  it('acusa série que nunca acontece', () => {
    expect(endError(weekly([1], '2027-01-08'), '2027-01-06')).toMatch('Nenhum dos dias');
    expect(endError(weekly([1], '2027-01-11'), '2027-01-06')).toBe(false);
  });
  it('término esquecido em item que não repete não bloqueia', () => {
    expect(endError({ ...once, until: '2020-01-01' }, '2027-01-06')).toBe(false);
    expect(cleanRecurrence({ ...once, until: '2020-01-01', weekdays: [1] })).toEqual(once);
    expect(cleanRecurrence({ freq: 'daily', interval: 0, weekdays: [1] })).toEqual({ freq: 'daily', interval: 1 });
  });
});

describe('próximas ocorrências', () => {
  it('primeira data da série semanal', () => {
    expect(firstOccurrence(weekly([1]), '2027-01-06')).toBe('2027-01-11');
    expect(firstOccurrence(weekly([1], undefined, 3), '2027-01-06')).toBe('2027-01-25');
    expect(firstOccurrence(weekly([3]), '2027-01-06')).toBe('2027-01-06');
    expect(firstOccurrence({ freq: 'monthly', interval: 2 }, '2027-01-31')).toBe('2027-01-31');
  });
  it('sabe se ainda há algo por vir', () => {
    expect(hasUpcoming(once, '2027-01-06', ['10:00'], now)).toBe(false);
    expect(hasUpcoming(once, '2027-01-06', ['10:01'], now)).toBe(true);
    expect(hasUpcoming(daily('2027-01-05'), '2027-01-01', ['23:00'], now)).toBe(false);
    expect(hasUpcoming(daily('2027-01-06'), '2027-01-01', ['08:00', '20:00'], now)).toBe(true);
    expect(hasUpcoming(daily('2027-01-06'), '2027-01-06', ['08:00'], now)).toBe(false);
    expect(hasUpcoming(daily(), '2020-01-01', ['08:00'], now)).toBe(true);
  });
  it('percebe antecedência que já passou', () => {
    expect(leadPassed(once, '2027-01-06', '10:20', 30, now)).toBe(true);
    expect(leadPassed(once, '2027-01-06', '10:31', 30, now)).toBe(false);
    expect(leadPassed(once, '2027-01-07', '09:00', 1440, now)).toBe(true);
    expect(leadPassed(once, '2027-01-06', '09:00', 30, now)).toBe(false);
  });
  it('o dia da semana acompanha a data, salvo escolha própria', () => {
    expect(moveStart(weekly([3]), '2027-01-06', '2027-01-08').weekdays).toEqual([5]);
    expect(moveStart(weekly([1, 3]), '2027-01-06', '2027-01-08').weekdays).toEqual([1, 3]);
  });
});

it('horário com dígitos demais é inválido, não cortado', () => {
  expect(isValidTime(normalizeTime('12345'))).toBe(false);
  expect(['1830', '7', '07:5'].map(normalizeTime)).toEqual(['18:30', '07:00', '07:50']);
});
