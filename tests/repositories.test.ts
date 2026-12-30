import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb, migrate } from '@/database/core';
import { buildAgenda, isLate, overdueBefore } from '@/domain/agenda';
import * as repo from '@/repositories';
import { DEFAULT_SETTINGS, loadSettings, saveSetting } from '@/repositories/settings';
import { freshDb } from './helpers/db';

const once = { freq: 'none', interval: 1 } as const;
const note = { title: '', body: '', category_id: null, tags: [], favorite: false, archived: false };
const task = {
  title: 'Tarefa', description: '', due_date: '2027-01-05', due_time: null, priority: 'medium' as const,
  category_id: null, tags: [], completed_at: null,
};
const med = {
  kind: 'medication' as const, name: 'Vitamina', dosage: '', unit: '', amount: '1', times: ['08:00', '20:00'],
  recurrence: { freq: 'daily' as const, interval: 1 }, start_date: '2027-01-01', end_date: null, notes: '', paused: false,
};
const trip = { name: 'Praia', destination: 'Natal', start_date: '2027-01-10', end_date: '2027-01-12', lodging: '', notes: '' };

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 0, 1) });
  await freshDb();
});
afterEach(() => { vi.useRealTimers(); });

describe('preferências', () => {
  it('guarda uma cor por tema e ignora valor inválido', async () => {
    await saveSetting('accentLight', '#6D28D9');
    await saveSetting('accentDark', 'roxo');
    expect(await loadSettings()).toEqual({ ...DEFAULT_SETTINGS, accentLight: '#6D28D9' });
    await saveSetting('tourSeen', true);
    expect((await loadSettings()).tourSeen).toBe(true);
  });
});

describe('repositórios', () => {
  it('migrar de novo não altera nada', async () => {
    await repo.insert('notes', note);
    await migrate(getDb());
    expect(await repo.listActive('notes')).toHaveLength(1);
  });

  it('grava tipos corretamente, versiona e marca para sincronizar', async () => {
    const id = await repo.insert('notes', { ...note, tags: ['casa'], favorite: true });
    await repo.update('notes', id, { title: 'Oi' });
    const n = await repo.findById('notes', id);
    expect(n).toMatchObject({ title: 'Oi', tags: ['casa'], favorite: true, archived: false, version: 2, dirty: 1 });
  });

  it('rejeita coluna desconhecida', async () => {
    await expect(repo.insert('notes', { ...note, x: 1 } as never)).rejects.toThrow('Coluna desconhecida');
  });

  it('pesquisa notas sem acento, por etiqueta e por categoria', async () => {
    const cat = await repo.insert('categories', { name: 'Família', color: '#112233' });
    await repo.insert('notes', { ...note, title: 'Reunião de condomínio', tags: ['prédio'] });
    await repo.insert('notes', { ...note, title: 'Festa', category_id: cat });
    expect(await repo.listNotes('active', 'reuniao PREDIO')).toHaveLength(1);
    expect(await repo.listNotes('active', 'familia')).toHaveLength(1);
    expect(await repo.listNotes('active', 'xyz')).toHaveLength(0);
  });

  it('lixeira: exclui e recupera', async () => {
    const id = await repo.insert('notes', note);
    await repo.remove('notes', id);
    expect(await repo.listNotes('active')).toHaveLength(0);
    expect(await repo.listNotes('trash')).toHaveLength(1);
    await repo.restoreNote(id);
    expect(await repo.listNotes('active')).toHaveLength(1);
  });

  it('dose: confirma, desfaz e registra esquecimento sem duplicar', async () => {
    const id = await repo.insert('medications', med);
    const status = async () =>
      buildAgenda(await repo.loadAgendaSource(), '2027-01-05', '2027-01-05').map((i) => i.status);
    expect(await status()).toEqual(['pending', 'pending']);
    await repo.recordDose(id, '2027-01-05', '08:00', 'taken');
    await repo.recordDose(id, '2027-01-05', '08:00', 'taken');
    expect(await status()).toEqual(['done', 'pending']);
    expect(await repo.listActive('consumption_records')).toHaveLength(1);
    await repo.recordDose(id, '2027-01-05', '08:00', 'missed');
    expect(await status()).toEqual(['missed', 'pending']);
    await repo.recordDose(id, '2027-01-05', '08:00', null);
    expect(await status()).toEqual(['pending', 'pending']);
  });

  it('dose de antes do cadastro não aparece como atrasada', async () => {
    vi.setSystemTime(new Date(2027, 0, 5, 13, 0));
    await repo.insert('medications', med);
    const items = buildAgenda(await repo.loadAgendaSource(), '2027-01-01', '2027-01-06');
    expect(items.map((i) => `${i.date} ${i.time}`)).toEqual(['2027-01-05 20:00', '2027-01-06 08:00', '2027-01-06 20:00']);
  });

  it('conclui só a ocorrência escolhida de um lembrete recorrente', async () => {
    const id = await repo.insert('reminders', {
      title: 'Água', description: '', date: '2027-01-01', time: '09:00', recurrence: { freq: 'daily', interval: 1 },
      lead_minutes: 0, priority: 'low', category_id: null, note_id: null, task_id: null, trip_id: null, event_id: null,
    });
    await repo.setDone({ kind: 'reminder', refId: id, date: '2027-01-02', time: '09:00' }, true);
    const items = buildAgenda(await repo.loadAgendaSource(), '2027-01-01', '2027-01-03');
    expect(items.map((i) => i.status)).toEqual(['pending', 'done', 'pending']);
  });

  it('dose registrada continua visível se o horário ou o término mudar', async () => {
    const id = await repo.insert('medications', med);
    await repo.recordDose(id, '2027-01-05', '08:00', 'taken');
    await repo.update('medications', id, { times: ['09:00'] });
    const day = async () => buildAgenda(await repo.loadAgendaSource(), '2027-01-05', '2027-01-05').map((i) => `${i.time} ${i.status}`);
    expect(await day()).toEqual(['08:00 done', '09:00 pending']);
    await repo.update('medications', id, { end_date: '2027-01-04' });
    expect(await day()).toEqual(['08:00 done']);
  });

  it('remarcar um lembrete concluído faz ele voltar a avisar', async () => {
    const data = {
      title: 'Ligar', description: '', date: '2027-01-05', time: '10:00', recurrence: once, lead_minutes: 0,
      priority: 'low' as const, category_id: null, note_id: null, task_id: null, trip_id: null, event_id: null,
    };
    const id = await repo.insert('reminders', data);
    const status = async () => buildAgenda(await repo.loadAgendaSource(), '2027-01-05', '2027-01-05')[0].status;
    await repo.recordOccurrence('reminder', id, '2027-01-05', 'done');
    await repo.saveScheduled('reminders', id, { ...data, title: 'Ligar já' });
    expect(await status()).toBe('done');
    await repo.saveScheduled('reminders', id, { ...data, time: '18:00' });
    expect(await status()).toBe('pending');
  });

  it('atrasados: tarefas de dias anteriores, sem as concluídas', async () => {
    const id = await repo.insert('tasks', task);
    const overdue = async () => overdueBefore(await repo.loadAgendaSource(), '2027-01-06');
    expect(await overdue()).toHaveLength(1);
    expect(isLate((await overdue())[0], '2027-01-06', '00:00')).toBe(true);
    await repo.setDone({ kind: 'task', refId: id, date: '2027-01-05', time: null }, true);
    expect(await overdue()).toHaveLength(0);
  });

  it('excluir viagem leva itens e lembretes; duplicar desmarca os itens', async () => {
    const id = await repo.insert('trips', trip);
    await repo.insert('trip_items', { trip_id: id, name: 'RG', category: 'Documentos', separated: true, packed: true, position: 0 });
    await repo.insert('reminders', {
      title: 'Mala', description: '', date: '2027-01-09', time: '09:00', recurrence: once, lead_minutes: 0,
      priority: 'low', category_id: null, note_id: null, task_id: null, trip_id: id, event_id: null,
    });
    const copy = await repo.duplicateTrip((await repo.findById('trips', id))!);
    await repo.removeTrip(id);
    const items = await repo.listActive('trip_items');
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ trip_id: copy, separated: false, packed: false });
    expect(await repo.listActive('reminders')).toHaveLength(0);
  });

  it('compras: adiciona em ordem, desmarca tudo, limpa os comprados e exclui a lista', async () => {
    const id = await repo.insert('shopping_lists', { name: 'Mercado' });
    const other = await repo.insert('shopping_lists', { name: 'Farmácia' });
    const rice = await repo.addShoppingItem(id, ' Arroz ', ' 5 kg ');
    await repo.addShoppingItem(id, 'Leite', '');
    const soap = await repo.addShoppingItem(other, 'Sabonete', '');
    await repo.update('shopping_items', rice, { bought: true });
    await repo.update('shopping_items', soap, { bought: true });
    expect(await repo.listShoppingItems(id)).toMatchObject([
      { name: 'Arroz', quantity: '5 kg', bought: true, position: 0 }, { name: 'Leite', bought: false, position: 1 },
    ]);
    await repo.resetShoppingList(id);
    expect((await repo.listShoppingItems(id)).some((i) => i.bought)).toBe(false);
    expect((await repo.listShoppingItems(other))[0].bought).toBe(true);
    await repo.update('shopping_items', rice, { bought: true });
    await repo.removeBoughtItems(id);
    expect((await repo.listShoppingItems(id)).map((i) => i.name)).toEqual(['Leite']);
    await repo.removeShoppingList(id);
    expect((await repo.listActive('shopping_items')).map((i) => i.name)).toEqual(['Sabonete']);
    expect((await repo.listActive('shopping_lists')).map((l) => l.name)).toEqual(['Farmácia']);
  });
});
