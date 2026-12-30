import { useLocalSearchParams, useRouter } from 'expo-router';
import { Archive, ArchiveRestore, Bold, Eye, Heading, Italic, List, ListTodo, Pencil, Star, Trash2 } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { AppState, TextInput, View } from 'react-native';
import { CategoryField, TagsField } from '@/components/fields';
import { Formatted } from '@/components/Formatted';
import { LinkedReminders } from '@/components/LinkedReminders';
import { Button, Empty, IconButton, Screen, Txt } from '@/components/ui';
import { DISPLAY, space } from '@/constants/theme';
import { useForm } from '@/hooks/useForm';
import { insert, remove, update, type Input } from '@/repositories';
import { useTheme } from '@/store/AppProvider';
import { errorMessage, notify } from '@/utils/dialogs';

type Draft = Input<'notes'>;
const empty = (): Draft => ({ title: '', body: '', category_id: null, tags: [], favorite: false, archived: false });

/** Salva sozinho: 500 ms após a última mudança, ao sair da tela e ao minimizar o app. */
function useAutosave(initialId: string) {
  const [id, setId] = useState<string | null>(initialId === 'new' ? null : initialId);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const s = useRef({ id, pending: null as Draft | null, timer: undefined as ReturnType<typeof setTimeout> | undefined, queue: Promise.resolve(), stopped: false });

  const flush = (): Promise<void> => {
    clearTimeout(s.current.timer);
    s.current.queue = s.current.queue.then(async () => {
      const draft = s.current.pending;
      if (!draft || s.current.stopped) return;
      s.current.pending = null;
      try {
        if (s.current.id) await update('notes', s.current.id, draft);
        else if (draft.title.trim() || draft.body.trim()) {
          s.current.id = await insert('notes', draft);
          setId(s.current.id);
        } else return;
        setStatus('saved');
      } catch {
        s.current.pending ??= draft;
        setStatus('error');
      }
    });
    return s.current.queue;
  };
  const queue = (draft: Draft) => {
    s.current.pending = draft;
    setStatus('saving');
    clearTimeout(s.current.timer);
    s.current.timer = setTimeout(() => void flush(), 500);
  };
  const stop = () => { s.current.stopped = true; clearTimeout(s.current.timer); };

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => { if (state !== 'active') void flush(); });
    return () => { sub.remove(); void flush(); };
  }, []);
  return { id, status, queue, flush, stop };
}

export default function NoteScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const router = useRouter();
  const { form, set, missing } = useForm('notes', params.id, empty);
  const { id, status, queue, flush, stop } = useAutosave(params.id);
  const [reading, setReading] = useState(false);
  const [selection, setSelection] = useState({ start: 0, end: 0 });

  if (missing) return <Screen title="Anotação"><Empty title="Esta anotação não existe mais" text="Procure na lixeira, em Anotações." /></Screen>;
  if (!form) return <Screen title="Anotação">{null}</Screen>;

  const change = (patch: Partial<Draft>) => { set(patch); queue({ ...form, ...patch }); };
  const wrap = (mark: string) => {
    const { start, end } = selection;
    const middle = form.body.slice(start, end) || 'texto';
    change({ body: form.body.slice(0, start) + mark + middle + mark + form.body.slice(end) });
  };
  const prefix = (mark: string) => {
    const at = form.body.lastIndexOf('\n', selection.start - 1) + 1;
    change({ body: form.body.slice(0, at) + mark + form.body.slice(at) });
  };
  const trash = async () => {
    stop();
    if (id) await remove('notes', id);
    router.back();
  };
  const toTask = async () => {
    try {
      await flush();
      const firstLine = form.body.trim().split('\n')[0];
      const taskId = await insert('tasks', {
        title: form.title.trim() || firstLine || 'Nova tarefa', description: form.title.trim() ? form.body : '',
        due_date: null, due_time: null, priority: 'medium', category_id: form.category_id, tags: form.tags, completed_at: null,
      });
      router.push({ pathname: '/tasks/[id]', params: { id: taskId } });
    } catch (e) { notify('Não foi possível criar a tarefa', errorMessage(e)); }
  };

  return (
    <Screen title="Anotação" right={
      <View style={{ flexDirection: 'row' }}>
        <IconButton icon={Star} label={form.favorite ? 'Remover dos favoritos' : 'Marcar como favorita'} filled={form.favorite}
          color={form.favorite ? t.kinds.reminder : t.ink} onPress={() => change({ favorite: !form.favorite })} />
        <IconButton icon={reading ? Pencil : Eye} label={reading ? 'Editar' : 'Ler com formatação'} onPress={() => setReading(!reading)} />
      </View>
    }>
      <View style={{ gap: space.sm }}>
        <TextInput accessibilityLabel="Título" placeholder="Título (opcional)" placeholderTextColor={t.muted} value={form.title}
          onChangeText={(title) => change({ title })} style={{ color: t.ink, fontSize: 24, fontFamily: DISPLAY, paddingVertical: 8 }} />
        <Txt variant="small" tone={status === 'error' ? 'danger' : 'muted'} accessibilityLiveRegion="polite">
          {status === 'saving' ? 'Salvando…' : status === 'saved' ? 'Salvo neste aparelho' : status === 'error' ? 'Não foi possível salvar. Continue editando para tentar de novo.' : 'Salva automaticamente'}
        </Txt>
        {reading ? <Formatted text={form.body} /> : (
          <>
            <View style={{ flexDirection: 'row' }}>
              <IconButton icon={Bold} label="Negrito" onPress={() => wrap('**')} />
              <IconButton icon={Italic} label="Itálico" onPress={() => wrap('_')} />
              <IconButton icon={Heading} label="Título de seção" onPress={() => prefix('# ')} />
              <IconButton icon={List} label="Lista" onPress={() => prefix('- ')} />
            </View>
            <TextInput accessibilityLabel="Texto da anotação" multiline placeholder="Escreva aqui…" placeholderTextColor={t.muted}
              autoFocus={params.id === 'new'} value={form.body} onChangeText={(body) => change({ body })}
              onSelectionChange={(e) => setSelection(e.nativeEvent.selection)}
              style={{ color: t.ink, fontSize: 17, lineHeight: 25, minHeight: 220, textAlignVertical: 'top' }} />
          </>
        )}
      </View>
      <CategoryField value={form.category_id} onChange={(category_id) => change({ category_id })} />
      <TagsField value={form.tags} onChange={(tags) => change({ tags })} />
      {id && (
        <>
          <LinkedReminders link="note_id" id={id} title={form.title || form.body.trim().split('\n')[0]} />
          <View style={{ gap: space.sm }}>
            <Button variant="soft" icon={ListTodo} label="Transformar em tarefa" onPress={() => void toTask()} />
            <Button variant="soft" icon={form.archived ? ArchiveRestore : Archive} label={form.archived ? 'Desarquivar' : 'Arquivar'}
              onPress={() => change({ archived: !form.archived })} />
            <Button variant="danger" icon={Trash2} label="Mover para a lixeira" onPress={() => void trash()} />
          </View>
        </>
      )}
    </Screen>
  );
}
