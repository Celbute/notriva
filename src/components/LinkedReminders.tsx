import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { View } from 'react-native';
import { space } from '@/constants/theme';
import { describeRecurrence } from '@/domain/recurrence';
import { useLive } from '@/hooks/useLive';
import { select } from '@/repositories';
import { formatShort } from '@/utils/dates';
import { Button, Row, Section } from './ui';

type Link = 'note_id' | 'task_id' | 'trip_id' | 'event_id';

/** Lembretes associados a uma anotação, tarefa, viagem ou compromisso. */
export function LinkedReminders({ link, id, title }: { link: Link; id: string; title: string }) {
  const router = useRouter();
  const reminders = useLive(() => select('reminders', `deleted_at IS NULL AND ${link} = ?`, [id], 'date, time'), [link, id]) ?? [];
  return (
    <Section title="Lembretes">
      <View style={{ gap: space.sm }}>
        {reminders.map((r) => (
          <Row key={r.id} title={r.title} subtitle={`${formatShort(r.date)}, ${r.time} · ${describeRecurrence(r.recurrence)}`}
            onPress={() => router.push({ pathname: '/reminders/[id]', params: { id: r.id } })} />
        ))}
        <Button variant="soft" icon={Plus} label="Criar lembrete"
          onPress={() => router.push({ pathname: '/reminders/[id]', params: { id: 'new', link, linkId: id, title } })} />
      </View>
    </Section>
  );
}
