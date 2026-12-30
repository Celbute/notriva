import { useEffect, useState } from 'react';
import { findById, type Input } from '@/repositories';
import { COLUMNS } from '@/database/schema';
import type { TableName, TableRows } from '@/types/models';

/**
 * Formulário ligado a uma tabela. `id === 'new'` começa com `initial`; senão
 * carrega o registro. `form` fica nulo enquanto carrega.
 */
export function useForm<T extends TableName>(table: T, id: string, initial: () => Input<T>) {
  const [form, setForm] = useState<Input<T> | null>(() => (id === 'new' ? initial() : null));
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (id === 'new') return;
    let active = true;
    findById(table, id).then((row) => {
      if (!active) return;
      if (!row || row.deleted_at) setMissing(true);
      else setForm(pick(table, row));
    }, () => active && setMissing(true));
    return () => { active = false; };
  }, [table, id]);
  const set = (patch: Partial<Input<T>>) => setForm((f) => (f ? { ...f, ...patch } : f));
  return { form, set, missing, isNew: id === 'new' };
}

function pick<T extends TableName>(table: T, row: TableRows[T]): Input<T> {
  const source = row as unknown as Record<string, unknown>;
  return Object.fromEntries(Object.keys(COLUMNS[table]).map((c) => [c, source[c]])) as Input<T>;
}
