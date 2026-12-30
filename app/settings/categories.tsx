import { Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Field, IconButton, Labeled, Row, Screen, Section, styles as ui, Txt } from '@/components/ui';
import { CATEGORY_COLORS, space } from '@/constants/theme';
import { useLive } from '@/hooks/useLive';
import { insert, listActive, remove, update } from '@/repositories';
import { useTheme } from '@/store/AppProvider';
import type { Category } from '@/types/models';
import { confirm, errorMessage, notify } from '@/utils/dialogs';

export default function Categories() {
  const t = useTheme();
  const categories = useLive(() => listActive('categories', 'name COLLATE NOCASE')) ?? [];
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const trimmed = name.trim();
  const repeated = categories.some((c) => c.id !== editing?.id && c.name.toLowerCase() === trimmed.toLowerCase());

  const edit = (c: Category | null) => { setEditing(c); setName(c?.name ?? ''); setColor(c?.color ?? CATEGORY_COLORS[0]); };
  const save = async () => {
    try {
      if (editing) await update('categories', editing.id, { name: trimmed, color });
      else await insert('categories', { name: trimmed, color });
      edit(null);
    } catch (e) { notify('Não foi possível salvar', errorMessage(e)); }
  };
  return (
    <Screen title="Categorias">
      <Section title={editing ? 'Editar categoria' : 'Nova categoria'}>
        <Field label="Nome" value={name} maxLength={60} error={repeated && 'Já existe uma categoria com este nome.'} onChangeText={setName} />
        <Labeled label="Cor">
          <View style={ui.wrap}>
            {CATEGORY_COLORS.map((c, i) => (
              <Pressable key={c} accessibilityRole="radio" accessibilityState={{ checked: c === color }} aria-checked={c === color} accessibilityLabel={`Cor ${i + 1}`}
                onPress={() => setColor(c)} style={{ width: 44, height: 44, borderRadius: 22, padding: 3, borderWidth: 3, borderColor: c === color ? t.ink : 'transparent' }}>
                <View style={{ flex: 1, borderRadius: 20, backgroundColor: c }} />
              </Pressable>
            ))}
          </View>
        </Labeled>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {editing && <Button variant="plain" label="Cancelar" onPress={() => edit(null)} />}
          <Button icon={editing ? undefined : Plus} label={editing ? 'Salvar' : 'Criar'} disabled={!trimmed || repeated} onPress={() => void save()} style={{ flex: 1 }} />
        </View>
      </Section>
      <Section title="Suas categorias">
        {categories.length === 0 && <Txt tone="muted">Categorias valem para anotações, tarefas e lembretes.</Txt>}
        {categories.map((c) => (
          <Row key={c.id} title={c.name} onPress={() => edit(c)}
            left={<View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c.color, margin: space.sm }} />}
            right={<IconButton icon={Trash2} label={`Excluir ${c.name}`} color={t.danger}
              onPress={() => confirm('Excluir categoria?', 'Os itens dela continuam existindo, sem categoria.', 'Excluir', () => {
                if (editing?.id === c.id) edit(null);
                void remove('categories', c.id);
              })} />} />
        ))}
      </Section>
    </Screen>
  );
}
