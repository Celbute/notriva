import { useLocalSearchParams, useRouter } from 'expo-router';
import { Copy, Luggage, Pencil, Plus, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { LinkedReminders } from '@/components/LinkedReminders';
import { Button, Card, CheckCircle, Choice, Empty, Field, IconButton, Labeled, Progress, Row, Screen, Section, Txt } from '@/components/ui';
import { TRIP_CATEGORIES } from '@/constants/options';
import { space } from '@/constants/theme';
import { useLive } from '@/hooks/useLive';
import { duplicateTrip, findById, insert, remove, removeTrip, select, update } from '@/repositories';
import { useTheme } from '@/store/AppProvider';
import type { TripItem } from '@/types/models';
import { diffDays, formatShort } from '@/utils/dates';
import { confirm, errorMessage, notify } from '@/utils/dialogs';

const BASICS: [category: string, name: string][] = [
  ['Documentos', 'Documento de identidade'], ['Documentos', 'Passagens e reservas'], ['Roupas', 'Roupas íntimas'],
  ['Roupas', 'Roupa de dormir'], ['Higiene pessoal', 'Escova e pasta de dente'], ['Higiene pessoal', 'Desodorante'],
  ['Medicamentos', 'Medicamentos de uso contínuo'], ['Eletrônicos', 'Carregador do celular'], ['Dinheiro e cartões', 'Cartões e dinheiro'],
];

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const router = useRouter();
  const trip = useLive(() => findById('trips', id), [id]);
  const items = useLive(() => select('trip_items', 'deleted_at IS NULL AND trip_id = ?', [id], 'position, created_at'), [id]) ?? [];
  const [name, setName] = useState('');
  const [category, setCategory] = useState(TRIP_CATEGORIES[0]);

  if (trip === undefined) return <Screen title="Viagem">{null}</Screen>;
  if (!trip || trip.deleted_at) return <Screen title="Viagem"><Empty title="Esta viagem não existe mais" text="Ela pode ter sido excluída." /></Screen>;

  const guard = (action: () => Promise<unknown>) => void action().catch((e) => notify('Não foi possível concluir', errorMessage(e)));
  const addItem = (itemName: string, cat: string, position = items.length) =>
    insert('trip_items', { trip_id: id, name: itemName, category: cat, separated: false, packed: false, position });
  const add = () => {
    if (!name.trim()) return;
    guard(() => addItem(name.trim(), category));
    setName('');
  };
  // Só vai para a mala o que foi separado; tirar da separação tira da mala.
  const toggle = (i: TripItem, field: 'separated' | 'packed') => {
    const on = !i[field];
    guard(() => update('trip_items', i.id, field === 'packed' ? { packed: on, ...(on && { separated: true }) } : { separated: on, ...(!on && { packed: false }) }));
  };
  const days = diffDays(trip.start_date, trip.end_date) + 1;
  const count = (f: 'separated' | 'packed') => items.filter((i) => i[f]).length;

  return (
    <Screen title={trip.name} right={<IconButton icon={Pencil} label="Editar viagem" onPress={() => router.push({ pathname: '/trips/edit', params: { id } })} />}>
      <Card>
        <Txt variant="strong">{[trip.destination, `${days} ${days === 1 ? 'dia' : 'dias'}`].filter(Boolean).join(' · ')}</Txt>
        <Txt tone="muted">{formatShort(trip.start_date)} a {formatShort(trip.end_date)}</Txt>
        {!!trip.lodging && <Txt>Hospedagem: {trip.lodging}</Txt>}
        {!!trip.notes && <Txt>{trip.notes}</Txt>}
        {items.length > 0 && (
          <>
            <Progress value={count('separated') / items.length} label={`${count('separated')} de ${items.length} separados`} />
            <Progress value={count('packed') / items.length} label={`${count('packed')} de ${items.length} na mala`} />
          </>
        )}
      </Card>

      {items.length === 0 && (
        <Empty title="Lista vazia" text="Comece com itens comuns a qualquer viagem ou adicione os seus."
          action={<Button variant="soft" label="Adicionar itens básicos" onPress={() => guard(async () => { for (const [i, [c, n]] of BASICS.entries()) await addItem(n, c, i); })} />} />
      )}
      {TRIP_CATEGORIES.map((c) => {
        const list = items.filter((i) => i.category === c);
        return list.length > 0 && (
          <Section key={c} title={c}>
            {list.map((i) => (
              <Row key={i.id} title={i.name} subtitle={i.packed ? 'Na mala' : i.separated ? 'Separado' : 'Falta separar'} done={i.packed}
                left={<CheckCircle checked={i.separated} label={`Separar ${i.name}`} onPress={() => toggle(i, 'separated')} />}
                right={
                  <View style={{ flexDirection: 'row' }}>
                    <IconButton icon={Luggage} label={i.packed ? `Tirar ${i.name} da mala` : `Colocar ${i.name} na mala`} color={i.packed ? t.accent : t.muted} onPress={() => toggle(i, 'packed')} />
                    <IconButton icon={X} label={`Remover ${i.name}`} color={t.muted} onPress={() => guard(() => remove('trip_items', i.id))} />
                  </View>
                } />
            ))}
          </Section>
        );
      })}
      <Section title="Adicionar item">
        <Field label="Item" value={name} onChangeText={setName} onSubmitEditing={add} submitBehavior="submit" returnKeyType="done" />
        <Labeled label="Categoria"><Choice options={TRIP_CATEGORIES.map((c) => ({ value: c, label: c }))} value={category} onChange={setCategory} /></Labeled>
        <Button icon={Plus} label="Adicionar" onPress={add} disabled={!name.trim()} />
      </Section>
      <LinkedReminders link="trip_id" id={id} title={`Preparar: ${trip.name}`} />
      <View style={{ gap: space.sm }}>
        <Button variant="soft" icon={Copy} label="Duplicar viagem e lista" onPress={() => guard(async () => router.replace({ pathname: '/trips/[id]', params: { id: await duplicateTrip(trip) } }))} />
        <Button variant="danger" icon={Trash2} label="Excluir viagem"
          onPress={() => confirm('Excluir viagem?', 'A lista e os lembretes desta viagem também serão excluídos.', 'Excluir', () => guard(async () => { await removeTrip(id); router.back(); }))} />
      </View>
    </Screen>
  );
}
