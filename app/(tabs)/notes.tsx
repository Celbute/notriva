import { useRouter } from 'expo-router';
import { Plus, Star } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Choice, Empty, Field, Row, Screen, Txt } from '@/components/ui';
import { space } from '@/constants/theme';
import { useLive, useNow } from '@/hooks/useLive';
import { listActive, listNotes, restoreNote, type NoteFilter } from '@/repositories';
import { useTheme } from '@/store/AppProvider';
import { formatRelative, toDateStr } from '@/utils/dates';

const FILTERS: { value: NoteFilter; label: string }[] = [
  { value: 'active', label: 'Todas' }, { value: 'favorites', label: 'Favoritas' },
  { value: 'archived', label: 'Arquivadas' }, { value: 'trash', label: 'Lixeira' },
];

export default function Notes() {
  const t = useTheme();
  const router = useRouter();
  const { today } = useNow();
  const [filter, setFilter] = useState<NoteFilter>('active');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const categories = useLive(() => listActive('categories', 'name COLLATE NOCASE')) ?? [];
  const notes = useLive(() => listNotes(filter, query, category), [filter, query, category]);
  const create = () => router.push({ pathname: '/notes/[id]', params: { id: 'new' } });
  const searching = !!query || !!category;

  return (
    <Screen tab title="Anotações" right={<Button icon={Plus} label="Nova" onPress={create} />}>
      <View style={{ gap: space.md }}>
        <Field label="Pesquisar" placeholder="Título, texto, etiqueta ou categoria" value={query} onChangeText={setQuery} returnKeyType="search" />
        <Choice options={FILTERS} value={filter} onChange={setFilter} />
        {categories.length > 0 && (
          <Choice value={category} onChange={(c) => setCategory(c === category ? null : c)}
            options={categories.map((c) => ({ value: c.id as string | null, label: c.name, color: c.color }))} />
        )}
      </View>
      <View style={{ gap: space.sm }}>
        {notes?.map((n) => {
          const snippet = n.body.replace(/[#*_]/g, '').trim();
          const deleted = n.deleted_at !== null;
          return (
            <Row key={n.id} title={n.title || snippet.split('\n')[0] || 'Sem título'}
              subtitle={[formatRelative(toDateStr(new Date(n.updated_at)), today), n.tags.map((x) => `#${x}`).join(' '), n.title ? snippet.replace(/\n+/g, ' ') : ''].filter(Boolean).join(' · ')}
              onPress={deleted ? undefined : () => router.push({ pathname: '/notes/[id]', params: { id: n.id } })}
              right={deleted ? <Button variant="plain" label="Recuperar" onPress={() => void restoreNote(n.id)} />
                : n.favorite && <View style={{ padding: space.sm }}><Star size={18} color={t.kinds.reminder} fill={t.kinds.reminder} /></View>} />
          );
        })}
        {notes?.length === 0 && (
          searching ? <Empty title="Nada encontrado" text="Tente outras palavras ou remova os filtros." />
          : filter === 'active' ? <Empty title="Nenhuma anotação ainda" text="Anote uma ideia, uma lista ou algo que não quer esquecer." action={<Button icon={Plus} label="Criar anotação" onPress={create} />} />
          : <Txt tone="muted" style={{ textAlign: 'center', padding: space.xl }}>Nada por aqui.</Txt>
        )}
      </View>
    </Screen>
  );
}
