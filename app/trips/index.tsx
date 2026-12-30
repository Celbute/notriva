import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { Button, Empty, Row, Screen, Section } from '@/components/ui';
import { useLive, useNow } from '@/hooks/useLive';
import { listActive } from '@/repositories';
import type { Trip } from '@/types/models';
import { formatShort } from '@/utils/dates';

export default function Trips() {
  const router = useRouter();
  const { today } = useNow();
  const trips = useLive(() => listActive('trips', 'start_date'));
  const items = useLive(() => listActive('trip_items')) ?? [];
  const next = trips?.filter((t) => t.end_date >= today) ?? [];
  const past = trips?.filter((t) => t.end_date < today).reverse() ?? [];
  const row = (t: Trip) => {
    const list = items.filter((i) => i.trip_id === t.id);
    return (
      <Row key={t.id} title={t.name} onPress={() => router.push({ pathname: '/trips/[id]', params: { id: t.id } })}
        subtitle={[t.destination, `${formatShort(t.start_date)} a ${formatShort(t.end_date)}`, list.length > 0 && `${list.filter((i) => i.packed).length} de ${list.length} na mala`].filter(Boolean).join(' · ')} />
    );
  };
  return (
    <Screen title="Viagens" footer={<Button icon={Plus} label="Nova viagem" onPress={() => router.push('/trips/edit')} style={{ flex: 1 }} />}>
      {next.length > 0 && <Section title="Próximas">{next.map(row)}</Section>}
      {past.length > 0 && <Section title="Anteriores">{past.map(row)}</Section>}
      {trips?.length === 0 && <Empty title="Nenhuma viagem" text="Cadastre uma viagem e monte a lista do que levar." />}
    </Screen>
  );
}
