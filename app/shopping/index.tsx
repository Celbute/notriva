import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { Button, Empty, Row, Screen, Section } from '@/components/ui';
import { useLive } from '@/hooks/useLive';
import { listActive } from '@/repositories';
import type { ShoppingList } from '@/types/models';

export default function ShoppingLists() {
  const router = useRouter();
  const lists = useLive(() => listActive('shopping_lists', 'created_at DESC'));
  const items = useLive(() => listActive('shopping_items'));
  const itemsOf = (l: ShoppingList) => items?.filter((i) => i.list_id === l.id) ?? [];
  const isDone = (l: ShoppingList) => itemsOf(l).length > 0 && itemsOf(l).every((i) => i.bought);
  const row = (l: ShoppingList) => {
    const list = itemsOf(l);
    return (
      <Row key={l.id} title={l.name} subtitle={list.length ? `${list.filter((i) => i.bought).length} de ${list.length} comprados` : 'Sem itens'}
        onPress={() => router.push({ pathname: '/shopping/[id]', params: { id: l.id } })} />
    );
  };
  const open = lists?.filter((l) => !isDone(l)) ?? [];
  const done = lists?.filter(isDone) ?? [];
  return (
    <Screen title="Compras" footer={<Button icon={Plus} label="Nova lista" onPress={() => router.push('/shopping/edit')} style={{ flex: 1 }} />}>
      {items && open.length > 0 && <Section title="Para comprar">{open.map(row)}</Section>}
      {items && done.length > 0 && <Section title="Tudo comprado">{done.map(row)}</Section>}
      {lists?.length === 0 && <Empty title="Nenhuma lista" text="Crie uma lista e marque os itens conforme for comprando." />}
    </Screen>
  );
}
