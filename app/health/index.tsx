import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { View } from 'react-native';
import { NotificationNotice } from '@/components/NotificationNotice';
import { Button, Card, Empty, Row, Screen, Section, styles as ui, Txt } from '@/components/ui';
import { space } from '@/constants/theme';
import { buildAgenda, doseLabel, isLate, type AgendaItem } from '@/domain/agenda';
import { describeRecurrence } from '@/domain/recurrence';
import { useLive, useNow } from '@/hooks/useLive';
import { loadAgendaSource, recordDose } from '@/repositories';
import type { Medication, MedicationKind } from '@/types/models';
import { toTimeStr } from '@/utils/dates';

export default function Health() {
  const router = useRouter();
  const { today } = useNow();
  const src = useLive(loadAgendaSource);
  if (!src) return <Screen title="Saúde">{null}</Screen>;
  const doses = buildAgenda({ ...src, reminders: [], events: [], tasks: [], trips: [] }, today, today);
  const create = (kind: MedicationKind) => router.push({ pathname: '/health/[id]', params: { id: 'new', kind } });
  const list = (kind: MedicationKind, title: string) => {
    const rows = src.medications.filter((m) => m.kind === kind);
    return rows.length > 0 && (
      <Section title={title}>
        {rows.map((m) => (
          <Row key={m.id} title={m.name} subtitle={schedule(m, today)} done={!!m.end_date && m.end_date < today}
            onPress={() => router.push({ pathname: '/health/[id]', params: { id: m.id } })} />
        ))}
      </Section>
    );
  };
  return (
    <Screen title="Saúde" footer={
      <>
        <Button icon={Plus} label="Medicamento" onPress={() => create('medication')} style={{ flex: 1 }} />
        <Button icon={Plus} variant="soft" label="Suplemento" onPress={() => create('supplement')} style={{ flex: 1 }} />
      </>
    }>
      <NotificationNotice />
      {src.medications.length === 0
        ? <Empty title="Nada cadastrado" text="Cadastre medicamentos e suplementos para receber avisos e registrar o que tomou." />
        : <Section title="Hoje">{doses.length ? doses.map((d) => <Dose key={d.key} item={d} />) : <Txt tone="muted">Nenhuma dose programada para hoje.</Txt>}</Section>}
      {list('medication', 'Medicamentos')}
      {list('supplement', 'Suplementos')}
      <Txt variant="small" tone="muted">O NOTRIVA ajuda a organizar horários. Ele não substitui a orientação de um profissional de saúde; siga sempre a sua prescrição.</Txt>
    </Screen>
  );
}

const schedule = (m: Medication, today: string) =>
  [m.paused ? 'Suspenso' : m.end_date && m.end_date < today ? 'Encerrado' : null, doseLabel(m), m.times.join(', '), describeRecurrence(m.recurrence)]
    .filter(Boolean).join(' · ');

function Dose({ item }: { item: AgendaItem }) {
  const { today, time } = useNow();
  const late = isLate(item, today, time);
  const mark = (s: 'taken' | 'missed' | null) => void recordDose(item.refId, item.date, item.time!, s);
  const at = item.recordedAt ? toTimeStr(new Date(item.recordedAt)) : '';
  return (
    <Card>
      <View style={ui.between}>
        <View style={{ flex: 1 }}>
          <Txt variant="strong">{item.title}</Txt>
          {!!item.subtitle && <Txt variant="small" tone="muted">{item.subtitle}</Txt>}
        </View>
        <Txt variant="title" tone={late ? 'danger' : 'ink'}>{item.time}</Txt>
      </View>
      {item.status === 'pending' ? (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button label="Já tomei" onPress={() => mark('taken')} style={{ flex: 1 }} />
          <Button variant="soft" label="Não tomei" onPress={() => mark('missed')} style={{ flex: 1 }} />
        </View>
      ) : (
        <View style={ui.between}>
          <Txt tone={item.status === 'done' ? 'accent' : 'danger'}>{item.status === 'done' ? `Confirmado às ${at}` : 'Registrado como não tomado'}</Txt>
          <Button variant="plain" label="Desfazer" onPress={() => mark(null)} />
        </View>
      )}
    </Card>
  );
}
