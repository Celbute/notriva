import type { Note, Trip } from '@/types/models';
import { insert, listActive, remove, removeWhere, restore, select, update } from './base';

export * from './base';
export * from './agenda';

// --- Exclusões que alcançam registros dependentes ---

export async function removeTask(id: string) {
  await removeWhere('subtasks', 'task_id = ?', [id]);
  await removeWhere('reminders', 'task_id = ?', [id]);
  await remove('tasks', id);
}
export async function removeTrip(id: string) {
  await removeWhere('trip_items', 'trip_id = ?', [id]);
  await removeWhere('reminders', 'trip_id = ?', [id]);
  await remove('trips', id);
}
export async function removeEvent(id: string) {
  await removeWhere('reminders', 'event_id = ?', [id]);
  await remove('calendar_events', id);
}
export async function removeShoppingList(id: string) {
  await removeWhere('shopping_items', 'list_id = ?', [id]);
  await remove('shopping_lists', id);
}

// --- Anotações ---

export type NoteFilter = 'active' | 'favorites' | 'archived' | 'trash';

const NOTE_WHERE: Record<NoteFilter, string> = {
  active: 'deleted_at IS NULL AND archived = 0',
  favorites: 'deleted_at IS NULL AND archived = 0 AND favorite = 1',
  archived: 'deleted_at IS NULL AND archived = 1',
  trash: 'deleted_at IS NOT NULL',
};

export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Busca sem distinguir acentos nem maiúsculas, o que o LIKE do SQLite não faz. */
export async function listNotes(filter: NoteFilter, query = '', categoryId: string | null = null): Promise<Note[]> {
  const notes = await select('notes', NOTE_WHERE[filter], [], 'updated_at DESC');
  const categories = new Map((await listActive('categories')).map((c) => [c.id, c.name]));
  const words = fold(query).split(/\s+/).filter(Boolean);
  return notes.filter((n) => {
    if (categoryId && n.category_id !== categoryId) return false;
    const text = fold([n.title, n.body, ...n.tags, categories.get(n.category_id ?? '') ?? ''].join(' '));
    return words.every((w) => text.includes(w));
  });
}
export const restoreNote = (id: string) => restore('notes', id);

// --- Viagens ---

/** Copia a viagem e sua lista, com os itens desmarcados. */
export async function duplicateTrip(trip: Trip): Promise<string> {
  const { name, destination, start_date, end_date, lodging, notes } = trip;
  const id = await insert('trips', { name: `${name} (cópia)`, destination, start_date, end_date, lodging, notes });
  const items = await select('trip_items', 'deleted_at IS NULL AND trip_id = ?', [trip.id], 'position');
  for (const i of items) {
    await insert('trip_items', {
      trip_id: id, name: i.name, category: i.category, position: i.position, separated: false, packed: false,
    });
  }
  return id;
}

// --- Compras ---

export const listShoppingItems = (listId: string) =>
  select('shopping_items', 'deleted_at IS NULL AND list_id = ?', [listId], 'position, created_at');

export async function addShoppingItem(listId: string, name: string, quantity: string): Promise<string> {
  const last = (await listShoppingItems(listId)).at(-1);
  return insert('shopping_items', {
    list_id: listId, name: name.trim(), quantity: quantity.trim(), bought: false, position: (last?.position ?? -1) + 1,
  });
}

/** Desmarca tudo, para usar a mesma lista na próxima compra. */
export async function resetShoppingList(listId: string): Promise<void> {
  for (const i of await listShoppingItems(listId)) if (i.bought) await update('shopping_items', i.id, { bought: false });
}
export const removeBoughtItems = (listId: string) => removeWhere('shopping_items', 'list_id = ? AND bought = 1', [listId]);
