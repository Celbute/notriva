import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, CheckCircle, Choice, Empty, Row, Screen } from '@/components/ui';
import { space } from '@/constants/theme';
import { useLive, useNow } from '@/hooks/useLive';
import { listActive, setDone } from '@/repositories';
import { useTheme } from '@/store/AppProvider';
import type { Task } from '@/types/models';
import { addDays, formatRelative, weekday } from '@/utils/dates';

type Filter = 'pending' | 'today' | 'week' | 'late' | 'done' | 'all';
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'pending', label: 'Pendentes' }, { value: 'today', label: 'Hoje' }, { value: 'week', label: 'Esta semana' },
  { value: 'late', label: 'Atrasadas' }, { value: 'done', label: 'Concluídas' }, { value: 'all', label: 'Todas' },
];
const RANK = { high: 0, medium: 1, low: 2 };

export default function Tasks() {
  const t = useTheme();
  const router = useRouter();
  const { today, time } = useNow();
  const [filter, setFilter] = useState<Filter>('pending');
  const tasks = useLive(() => listActive('tasks'));
  const subtasks = useLive(() => listActive('subtasks')) ?? [];

  const late = (x: Task) => !x.completed_at && !!x.due_date && (x.due_date < today || (x.due_date === today && !!x.due_time && x.due_time < time));
  const weekStart = addDays(today, -weekday(today));
  const match: Record<Filter, (x: Task) => boolean> = {
    pending: (x) => !x.completed_at,
    today: (x) => x.due_date === today,
    week: (x) => !!x.due_date && x.due_date >= weekStart && x.due_date <= addDays(weekStart, 6),
    late, done: (x) => !!x.completed_at, all: () => true,
  };
  const shown = tasks?.filter(match[filter]).sort((a, b) =>
    Number(!!a.completed_at) - Number(!!b.completed_at) ||
    (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') || RANK[a.priority] - RANK[b.priority]);
  const create = () => router.push({ pathname: '/tasks/[id]', params: { id: 'new' } });

  return (
    <Screen tab title="Tarefas" right={<Button icon={Plus} label="Nova" onPress={create} />}>
      <Choice options={FILTERS} value={filter} onChange={setFilter} />
      <View style={{ gap: space.sm }}>
        {shown?.map((x) => {
          const steps = subtasks.filter((s) => s.task_id === x.id);
          return (
            <Row key={x.id} title={x.title} done={!!x.completed_at} tint={late(x) ? t.danger : undefined}
              subtitle={[
                late(x) && 'Atrasada', x.due_date && `${formatRelative(x.due_date, today)}${x.due_time ? `, ${x.due_time}` : ''}`,
                x.priority === 'high' && 'Prioridade alta', steps.length > 0 && `${steps.filter((s) => s.done).length} de ${steps.length} etapas`,
              ].filter(Boolean).join(' · ')}
              left={<CheckCircle checked={!!x.completed_at} label={`Concluir ${x.title}`}
                onPress={() => void setDone({ kind: 'task', refId: x.id, date: '', time: null }, !x.completed_at)} />}
              onPress={() => router.push({ pathname: '/tasks/[id]', params: { id: x.id } })} />
          );
        })}
        {shown?.length === 0 && (filter === 'pending'
          ? <Empty title="Tudo em dia" text="Você não tem tarefas pendentes." action={<Button icon={Plus} label="Criar tarefa" onPress={create} />} />
          : <Empty title="Nenhuma tarefa aqui" text="Escolha outro filtro para ver mais." />)}
      </View>
    </Screen>
  );
}
