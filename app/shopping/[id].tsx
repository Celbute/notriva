import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Eraser, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, CheckCircle, Empty, Field, IconButton, Progress, Row, Screen, Section } from '@/components/ui';
import { space } from '@/constants/theme';
import { useLive } from '@/hooks/useLive';
import { addShoppingItem, findById, listShoppingItems, remove, removeBoughtItems, removeShoppingList, resetShoppingList, update } from '@/repositories';
import { useTheme } from '@/store/AppProvider';
import type { ShoppingItem } from '@/types/models';
import { confirm, errorMessage, notify } from '@/utils/dialogs';

export default function ShoppingListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const router = useRouter();
  const list = useLive(() => findById('shopping_lists', id), [id]);
  const items = useLive(() => listShoppingItems(id), [id]);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [editing, setEditing] = useState<string | null>(null);

  if (list === undefined || !items) return <Screen title="Lista de compras">{null}</Screen>;
  if (!list || list.deleted_at) return <Screen title="Lista de compras"><Empty title="Esta lista não existe mais" text="Ela pode ter sido excluída." /></Screen>;

  const guard = (action: () => Promise<unknown>) => void action().catch((e) => notify('Não foi possível concluir', errorMessage(e)));
  const fill = (item: ShoppingItem | null) => {
    setEditing(item?.id ?? null);
    setName(item?.name ?? '');
    setQuantity(item?.quantity ?? '');
  };
  const save = () => {
    if (!name.trim()) return;
    guard(() => (editing
      ? update('shopping_items', editing, { name: name.trim(), quantity: quantity.trim() })
      : addShoppingItem(id, name, quantity)));
    fill(null);
  };
  const toggle = (i: ShoppingItem) => guard(() => update('shopping_items', i.id, { bought: !i.bought }));

  const missing = items.filter((i) => !i.bought);
  const bought = items.filter((i) => i.bought);
  const row = (i: ShoppingItem) => (
    <Row key={i.id} title={i.name} subtitle={i.quantity} done={i.bought} onPress={() => toggle(i)}
      left={<CheckCircle checked={i.bought} label={`Comprado: ${i.name}`} onPress={() => toggle(i)} />}
      right={
        <View style={{ flexDirection: 'row' }}>
          <IconButton icon={Pencil} label={`Editar ${i.name}`} color={t.muted} onPress={() => fill(i)} />
          <IconButton icon={X} label={`Remover ${i.name}`} color={t.muted}
            onPress={() => { if (editing === i.id) fill(null); guard(() => remove('shopping_items', i.id)); }} />
        </View>
      } />
  );

  return (
    <Screen title={list.name} right={<IconButton icon={Pencil} label="Editar nome da lista" onPress={() => router.push({ pathname: '/shopping/edit', params: { id } })} />}>
      <Card>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 2 }}>
            <Field label={editing ? 'Editar item' : 'Item'} value={name} onChangeText={setName} onSubmitEditing={save}
              submitBehavior="submit" returnKeyType="done" placeholder="Ex.: arroz" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Quantidade" value={quantity} onChangeText={setQuantity} onSubmitEditing={save}
              submitBehavior="submit" returnKeyType="done" placeholder="Ex.: 5 kg" />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {editing && <Button variant="plain" label="Cancelar" onPress={() => fill(null)} />}
          <Button icon={editing ? Check : Plus} label={editing ? 'Salvar item' : 'Adicionar'} onPress={save} disabled={!name.trim()} style={{ flex: 1 }} />
        </View>
      </Card>

      {items.length > 0 && <Progress value={bought.length / items.length} label={`${bought.length} de ${items.length} comprados`} />}
      {items.length === 0 && <Empty title="Lista vazia" text="Adicione o primeiro item acima. A quantidade é opcional." />}
      {missing.length > 0 && <Section title="Falta comprar">{missing.map(row)}</Section>}
      {bought.length > 0 && <Section title="Comprados">{bought.map(row)}</Section>}

      <View style={{ gap: space.sm }}>
        {bought.length > 0 && (
          <>
            <Button variant="soft" icon={RotateCcw} label="Desmarcar tudo" onPress={() => guard(() => resetShoppingList(id))} />
            <Button variant="plain" icon={Eraser} label="Remover comprados"
              onPress={() => confirm('Remover comprados?', 'Os itens já comprados sairão desta lista.', 'Remover', () => { fill(null); guard(() => removeBoughtItems(id)); })} />
          </>
        )}
        <Button variant="danger" icon={Trash2} label="Excluir lista"
          onPress={() => confirm('Excluir lista?', 'Todos os itens desta lista também serão excluídos.', 'Excluir', () => guard(async () => { await removeShoppingList(id); router.back(); }))} />
      </View>
    </Screen>
  );
}
