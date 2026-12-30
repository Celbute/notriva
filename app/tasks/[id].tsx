import { useLocalSearchParams } from 'expo-router';
import { Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { CategoryField, DateField, TagsField, TimeField } from '@/components/fields';
import { FormScreen } from '@/components/FormScreen';
import { LinkedReminders } from '@/components/LinkedReminders';
import { Button, CheckCircle, Choice, Field, IconButton, Labeled, Progress, Row, Section, Toggle } from '@/components/ui';
import { PRIORITIES } from '@/constants/options';
import { space } from '@/constants/theme';
import { useForm } from '@/hooks/useForm';
import { useLive } from '@/hooks/useLive';
import { insert, remove, removeTask, select, update, type Input } from '@/repositories';
import { isValidTime } from '@/utils/dates';

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { form, set, missing, isNew } = useForm('tasks', id, (): Input<'tasks'> => ({
    title: '', description: '', due_date: null, due_time: null, priority: 'medium', category_id: null, tags: [], completed_at: null,
  }));
  // Etapas digitadas antes de a tarefa existir ficam aqui até salvar.
  const [drafts, setDrafts] = useState<string[]>([]);

  const save = async () => {
    const data = { ...form!, title: form!.title.trim(), due_time: form!.due_date ? form!.due_time || null : null };
    if (!isNew) return update('tasks', id, data);
    const taskId = await insert('tasks', data);
    for (const [position, title] of drafts.entries()) await insert('subtasks', { task_id: taskId, title, done: false, position });
  };

  return (
    <FormScreen title={isNew ? 'Nova tarefa' : 'Tarefa'} loading={!form} missing={missing} onSave={save}
      onDelete={isNew ? undefined : () => removeTask(id)} deleteMessage="As etapas e os lembretes desta tarefa também serão excluídos."
      errors={form ? {
        title: !form.title.trim() && 'Dê um título à tarefa.',
        time: !!form.due_date && !!form.due_time && !isValidTime(form.due_time) && 'Use o formato HH:MM, de 00:00 a 23:59.',
      } : {}}>
      {(e) => form && (
        <>
          <Field label="Título" value={form.title} error={e.title} autoFocus={isNew} placeholder="O que precisa ser feito?" onChangeText={(title) => set({ title })} />
          <Field label="Descrição" multiline value={form.description} onChangeText={(description) => set({ description })} />
          <DateField label="Prazo" optional value={form.due_date} onChange={(due_date) => set({ due_date })} />
          {form.due_date && <TimeField label="Horário (opcional)" hint="Com horário, você recebe uma notificação." value={form.due_time ?? ''} error={e.time} onChange={(due_time) => set({ due_time })} />}
          <Labeled label="Prioridade"><Choice options={PRIORITIES} value={form.priority} onChange={(priority) => set({ priority })} /></Labeled>
          {!isNew && <Toggle label="Concluída" value={!!form.completed_at} onChange={(v) => set({ completed_at: v ? new Date().toISOString() : null })} />}
          {isNew
            ? <Steps items={drafts.map((title, i) => ({ key: String(i), title, done: false }))}
                onAdd={(title) => setDrafts([...drafts, title])} onRemove={(k) => setDrafts(drafts.filter((_, i) => String(i) !== k))} />
            : <SavedSteps taskId={id} />}
          <CategoryField value={form.category_id} onChange={(category_id) => set({ category_id })} />
          <TagsField value={form.tags} onChange={(tags) => set({ tags })} />
          {!isNew && <LinkedReminders link="task_id" id={id} title={form.title} />}
        </>
      )}
    </FormScreen>
  );
}

function SavedSteps({ taskId }: { taskId: string }) {
  const steps = useLive(() => select('subtasks', 'deleted_at IS NULL AND task_id = ?', [taskId], 'position, created_at'), [taskId]) ?? [];
  return (
    <Steps items={steps.map((s) => ({ key: s.id, title: s.title, done: s.done }))}
      onToggle={(id, done) => void update('subtasks', id, { done })} onRemove={(id) => void remove('subtasks', id)}
      onAdd={(title) => void insert('subtasks', { task_id: taskId, title, done: false, position: steps.length })} />
  );
}

function Steps({ items, onAdd, onRemove, onToggle }: {
  items: { key: string; title: string; done: boolean }[];
  onAdd: (title: string) => void; onRemove: (key: string) => void; onToggle?: (key: string, done: boolean) => void;
}) {
  const [draft, setDraft] = useState('');
  const add = () => { if (draft.trim()) { onAdd(draft.trim()); setDraft(''); } };
  const done = items.filter((i) => i.done).length;
  return (
    <Section title="Etapas">
      {items.length > 0 && onToggle && <Progress value={done / items.length} label={`${done} de ${items.length} concluídas`} />}
      <View style={{ gap: space.sm }}>
        {items.map((i) => (
          <Row key={i.key} title={i.title} done={i.done}
            left={onToggle && <CheckCircle checked={i.done} label={`Concluir etapa ${i.title}`} onPress={() => onToggle(i.key, !i.done)} />}
            right={<IconButton icon={X} label={`Remover etapa ${i.title}`} onPress={() => onRemove(i.key)} />} />
        ))}
        <Field label="Nova etapa" value={draft} onChangeText={setDraft} onSubmitEditing={add} submitBehavior="submit" returnKeyType="done" />
        <Button variant="soft" icon={Plus} label="Adicionar etapa" onPress={add} disabled={!draft.trim()} />
      </View>
    </Section>
  );
}
