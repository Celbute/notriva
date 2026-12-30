import { describe, expect, it } from 'vitest';
import type { AgendaSource } from '@/domain/agenda';
import { diffPlan, planNotifications, type NotificationPreferences } from '@/domain/notificationPlan';
import type { Medication, Reminder } from '@/types/models';

const meta = { created_at: '', updated_at: '', deleted_at: null };
const reminder = (p: Partial<Reminder> = {}): Reminder => ({
  ...meta, id: 'r1', title: 'Pagar conta', description: '', date: '2027-01-10', time: '08:00',
  recurrence: { freq: 'none', interval: 1 }, lead_minutes: 0, priority: 'medium',
  category_id: null, note_id: null, task_id: null, trip_id: null, event_id: null, ...p,
});
const med: Medication = {
  ...meta, id: 'm1', kind: 'medication', name: 'Losartana', dosage: '50', unit: 'mg', amount: '1 comprimido',
  times: ['08:00', '20:00'], recurrence: { freq: 'daily', interval: 1 }, start_date: '2027-01-01',
  end_date: null, notes: '', paused: false,
};
const source = (p: Partial<AgendaSource>): AgendaSource => ({
  reminders: [], events: [], medications: [], consumption: [], occurrences: [], tasks: [], trips: [], ...p,
});
const prefs: NotificationPreferences = {
  enabled: { reminder: true, event: true, medication: true, task: true }, hideHealthDetails: true,
};
const now = new Date(2027, 0, 9, 12, 0);
const plan = (s: Partial<AgendaSource>, p = prefs, limit = 60) => planNotifications(source(s), [], p, now, limit);

describe('planejador de notificações', () => {
  it('aplica a antecedência e ignora o passado', () => {
    const [n] = plan({ reminders: [reminder({ lead_minutes: 30 }), reminder({ id: 'r2', date: '2027-01-08' })] });
    expect(n.fireAt).toEqual(new Date(2027, 0, 10, 7, 30));
    expect(n.body).toBe('Às 08:00');
    expect(plan({ reminders: [reminder({ date: '2027-01-08' })] })).toHaveLength(0);
  });
  it('não notifica ocorrência concluída, só as demais', () => {
    const r = reminder({ recurrence: { freq: 'daily', interval: 1, until: '2027-01-12' } });
    const out = plan({
      reminders: [r],
      occurrences: [{ ...meta, id: 'o', kind: 'reminder', ref_id: 'r1', date: '2027-01-11', status: 'done', recorded_at: '' }],
    });
    expect(out.map((n) => n.date)).toEqual(['2027-01-10', '2027-01-12']);
  });
  it('esconde dados de saúde quando pedido', () => {
    const hidden = plan({ medications: [med] })[0];
    expect(hidden.title + hidden.body).not.toMatch(/Losartana|50/);
    expect(plan({ medications: [med] }, { ...prefs, hideHealthDetails: false })[0].title).toBe('Losartana');
  });
  it('respeita suspensão e categorias desativadas', () => {
    expect(plan({ medications: [{ ...med, paused: true }] })).toHaveLength(0);
    expect(plan({ medications: [med] }, { ...prefs, enabled: { ...prefs.enabled, medication: false } })).toHaveLength(0);
  });
  it('respeita o limite do sistema e reserva a última vaga para o aviso', () => {
    const out = plan({ medications: [med] }, prefs, 10);
    expect(out).toHaveLength(10);
    expect(out.at(-1)!.kind).toBe('refresh');
  });
  it('é estável (sem duplicatas) e troca o id quando o horário muda', () => {
    const a = plan({ reminders: [reminder()] });
    expect(diffPlan(a.map((n) => n.id), plan({ reminders: [reminder()] }))).toEqual({ cancel: [], schedule: [] });
    const d = diffPlan(a.map((n) => n.id), plan({ reminders: [reminder({ time: '09:00' })] }));
    expect(d.cancel).toHaveLength(1);
    expect(d.schedule).toHaveLength(1);
  });
  it('mantém o adiamento só enquanto o item estiver pendente', () => {
    const s = { id: 's', kind: 'reminder' as const, ref_id: 'r1', date: '2027-01-09', time: '11:55', fire_at: new Date(2027, 0, 9, 12, 5).toISOString() };
    const r = reminder({ date: '2027-01-09', time: '11:55' });
    expect(planNotifications(source({ reminders: [r] }), [s], prefs, now, 60)).toHaveLength(1);
    const done = { ...meta, id: 'o', kind: 'reminder' as const, ref_id: 'r1', date: '2027-01-09', status: 'done' as const, recorded_at: '' };
    expect(planNotifications(source({ reminders: [r], occurrences: [done] }), [s], prefs, now, 60)).toHaveLength(0);
  });
  it('avisa na hora quando a antecedência já tinha passado ao salvar', () => {
    const r = reminder({ date: '2027-01-09', time: '12:20', lead_minutes: 30, updated_at: new Date(2027, 0, 9, 11, 59).toISOString() });
    const [n] = plan({ reminders: [r] });
    expect(n?.fireAt).toEqual(new Date(2027, 0, 9, 12, 20));
    // Salvo antes do momento do aviso: ele já tocou, não repete.
    expect(plan({ reminders: [{ ...r, updated_at: new Date(2027, 0, 9, 9, 0).toISOString() }] })).toHaveLength(0);
  });
  it('agenda o que está a meses de distância', () => {
    const out = plan({ reminders: [reminder({ date: '2027-06-10' }), reminder({ id: 'r2', date: '2029-02-01' })] });
    expect(out.map((n) => n.date)).toEqual(['2027-06-10', '2029-02-01']);
  });
});
