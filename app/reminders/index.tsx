import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { AgendaList } from '@/components/AgendaList';
import { NotificationNotice } from '@/components/NotificationNotice';
import { Button, Empty, Row, Screen, Section } from '@/components/ui';
import { buildAgenda, overdueBefore } from '@/domain/agenda';
import { describeRecurrence } from '@/domain/recurrence';
import { useLive, useNow } from '@/hooks/useLive';
import { loadAgendaSource } from '@/repositories';
import { addDays, formatShort } from '@/utils/dates';

export default function Reminders() {
  const router = useRouter();
  const { today } = useNow();
  const src = useLive(loadAgendaSource);
  const create = () => router.push({ pathname: '/reminders/[id]', params: { id: 'new' } });
  if (!src) return <Screen title="Lembretes">{null}</Screen>;

  const only = { ...src, events: [], medications: [], tasks: [], trips: [] };
  const late = overdueBefore(only, today);
  const next = buildAgenda(only, today, addDays(today, 7));
  return (
    <Screen title="Lembretes" footer={<Button icon={Plus} label="Novo lembrete" onPress={create} style={{ flex: 1 }} />}>
      <NotificationNotice />
      {late.length > 0 && <Section title="Atrasados"><AgendaList items={late} showDate /></Section>}
      {next.length > 0 && <Section title="Próximos 7 dias"><AgendaList items={next} showDate /></Section>}
      {src.reminders.length > 0 && (
        <Section title="Todos">
          {[...src.reminders].sort((a, b) => b.date.localeCompare(a.date)).map((r) => (
            <Row key={r.id} title={r.title} subtitle={`${formatShort(r.date)}, ${r.time} · ${describeRecurrence(r.recurrence)}`}
              onPress={() => router.push({ pathname: '/reminders/[id]', params: { id: r.id } })} />
          ))}
        </Section>
      )}
      {src.reminders.length === 0 && <Empty title="Nenhum lembrete" text="Crie um lembrete e receba uma notificação na hora certa, mesmo sem internet." />}
    </Screen>
  );
}
