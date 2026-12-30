import { describe, expect, it } from 'vitest';
import { describeRecurrence, occurrencesBetween, occursOn } from '@/domain/recurrence';
import { addDays, addMonths, diffDays, isValidDate, isValidTime, normalizeTime, weekday } from '@/utils/dates';

describe('datas', () => {
  it('faz aritmética sem sofrer com horário de verão e anos bissextos', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffDays('2026-01-01', '2027-01-01')).toBe(365);
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15');
    expect(weekday('2026-12-30')).toBe(3); // quarta
  });
  it('valida entradas', () => {
    expect(isValidDate('2027-02-29')).toBe(false);
    expect(isValidDate('2028-02-29')).toBe(true);
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('08:05')).toBe(true);
    expect(['8', '830', '2355', '8:30', ''].map(normalizeTime)).toEqual(['08:00', '08:30', '23:55', '08:30', '']);
  });
});

describe('recorrência', () => {
  const between = occurrencesBetween;
  it('única', () => {
    expect(between({ freq: 'none', interval: 1 }, '2027-01-05', '2027-01-01', '2027-01-31')).toEqual(['2027-01-05']);
    expect(between({ freq: 'none', interval: 1 }, '2027-02-05', '2027-01-01', '2027-01-31')).toEqual([]);
  });
  it('diária com intervalo e término inclusivo', () => {
    expect(between({ freq: 'daily', interval: 3, until: '2027-01-07' }, '2027-01-01', '2027-01-01', '2027-02-01'))
      .toEqual(['2027-01-01', '2027-01-04', '2027-01-07']);
  });
  it('semanal em dias específicos, a cada duas semanas', () => {
    // 2027-01-04 é segunda; seg e sex, semana sim, semana não.
    expect(between({ freq: 'weekly', interval: 2, weekdays: [1, 5] }, '2027-01-04', '2027-01-01', '2027-01-31'))
      .toEqual(['2027-01-04', '2027-01-08', '2027-01-18', '2027-01-22']);
  });
  it('mensal no dia 31 cai no último dia dos meses curtos', () => {
    expect(between({ freq: 'monthly', interval: 1 }, '2027-01-31', '2027-01-01', '2027-04-30'))
      .toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  });
  it('anual em 29 de fevereiro', () => {
    const rule = { freq: 'yearly', interval: 1 } as const;
    expect(occursOn(rule, '2028-02-29', '2029-02-28')).toBe(true);
    expect(occursOn(rule, '2028-02-29', '2032-02-28')).toBe(false);
    expect(occursOn(rule, '2028-02-29', '2032-02-29')).toBe(true);
  });
  it('nunca ocorre antes do início', () => {
    expect(occursOn({ freq: 'daily', interval: 1 }, '2027-01-10', '2027-01-09')).toBe(false);
  });
  it('os saltos mensais e anuais batem com a regra dia a dia', () => {
    for (const freq of ['monthly', 'yearly'] as const) for (const interval of [1, 2, 5]) {
      for (const start of ['2027-01-31', '2028-02-29', '2026-11-30', '2027-06-01']) {
        for (const from of ['2026-01-01', '2027-02-28', '2029-03-01']) {
          for (const until of [undefined, '2030-02-28']) {
            const rule = { freq, interval, until };
            const slow: string[] = [];
            for (let d = from; d <= '2032-12-31'; d = addDays(d, 1)) if (occursOn(rule, start, d)) slow.push(d);
            expect(between(rule, start, from, '2032-12-31')).toEqual(slow);
          }
        }
      }
    }
  });
  it('descreve em português', () => {
    expect(describeRecurrence({ freq: 'weekly', interval: 1, weekdays: [5, 1] })).toBe('Toda semana: seg, sex');
    expect(describeRecurrence({ freq: 'daily', interval: 2 })).toBe('A cada 2 dias');
  });
});
