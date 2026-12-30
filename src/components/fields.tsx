import { useRouter } from 'expo-router';
import { CalendarDays, Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, TextInput, View } from 'react-native';
import { radius, space } from '@/constants/theme';
import { NO_RECURRENCE } from '@/domain/recurrence';
import { firstOccurrence } from '@/domain/schedule';
import { useLive, useNow } from '@/hooks/useLive';
import { listActive } from '@/repositories';
import { useTheme } from '@/store/AppProvider';
import type { DateStr, Frequency, Recurrence, TimeStr } from '@/types/models';
import { formatLong, isValidTime, normalizeTime, weekday, WEEKDAYS_SHORT } from '@/utils/dates';
import { MonthGrid } from './MonthGrid';
import { Button, Chip, Choice, Field, Labeled, styles as ui, Txt } from './ui';

export function DateField({ label, value, onChange, optional, min, error }: {
  label: string; value: DateStr | null; onChange: (d: DateStr | null) => void; optional?: boolean; error?: string | false;
  /** Primeiro dia que pode ser escolhido. */
  min?: DateStr;
}) {
  const t = useTheme();
  const { today } = useNow();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(value ?? today);
  const pick = (d: DateStr | null) => { onChange(d); setOpen(false); };
  return (
    <Labeled label={label} error={error}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ? formatLong(value) : 'sem data'}`}
        onPress={() => { setMonth(value ?? (min && min > today ? min : today)); setOpen(true); }}
        style={[ui.input, ui.between, { backgroundColor: t.surface, borderColor: error ? t.danger : t.line }]}>
        <Txt tone={value ? 'ink' : 'muted'} style={{ flexShrink: 1 }}>
          {value ? `${formatLong(value)}${value.slice(0, 4) === today.slice(0, 4) ? '' : ` de ${value.slice(0, 4)}`}` : 'Escolher data'}
        </Txt>
        <CalendarDays size={18} color={t.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityLabel="Fechar calendário" onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'center', padding: space.lg }}>
          <Pressable accessible={false} style={{ backgroundColor: t.surface, borderRadius: radius.lg, padding: space.md, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
            <MonthGrid month={month} selected={value} today={today} min={min} onMonth={setMonth} onSelect={pick} />
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
              {optional && <Button variant="plain" label="Sem data" onPress={() => pick(null)} />}
              {(!min || min <= today) && <Button variant="plain" label="Hoje" onPress={() => pick(today)} />}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Labeled>
  );
}

export function TimeField({ label, value, onChange, error, hint }: {
  label: string; value: string; onChange: (t: string) => void; error?: string | false; hint?: string;
}) {
  // Mostra o que foi digitado, mas entrega sempre o valor já completo: dá para
  // tocar em Salvar sem sair do campo.
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Field label={label} value={draft ?? value} error={error} hint={hint} placeholder="08:00" maxLength={5}
      keyboardType="numbers-and-punctuation" selectTextOnFocus onBlur={() => setDraft(null)}
      onChangeText={(raw) => { setDraft(raw); onChange(normalizeTime(raw)); }} />
  );
}

const FREQS: { value: Frequency; label: string }[] = [
  { value: 'none', label: 'Não repete' }, { value: 'daily', label: 'Dia' }, { value: 'weekly', label: 'Semana' },
  { value: 'monthly', label: 'Mês' }, { value: 'yearly', label: 'Ano' },
];
const UNIT: Record<Frequency, string> = { none: '', daily: 'dias', weekly: 'semanas', monthly: 'meses', yearly: 'anos' };

export function RecurrenceField({ value, onChange, start, frequencies = FREQS.map((f) => f.value), withUntil = true, error }: {
  value: Recurrence; onChange: (r: Recurrence) => void; start: DateStr; frequencies?: Frequency[]; withUntil?: boolean; error?: string | false;
}) {
  const days = value.weekdays ?? [weekday(start)];
  const toggleDay = (d: number) => {
    const next = days.includes(d) ? days.filter((x) => x !== d) : [...days, d];
    if (next.length) onChange({ ...value, weekdays: next.sort() });
  };
  const first = value.freq === 'weekly' ? firstOccurrence(value, start) : null;
  return (
    <View style={{ gap: space.md }}>
      <Labeled label="Repetir a cada">
        <Choice options={FREQS.filter((f) => frequencies.includes(f.value))} value={value.freq}
          onChange={(freq) => onChange(freq === 'none' ? NO_RECURRENCE : { freq, interval: 1, until: value.until, ...(freq === 'weekly' && { weekdays: days }) })} />
      </Labeled>
      {value.freq === 'weekly' && (
        <Labeled label="Nos dias">
          <View style={ui.wrap}>
            {WEEKDAYS_SHORT.map((w, i) => <Chip key={w} label={w} selected={days.includes(i)} onPress={() => toggleDay(i)} />)}
          </View>
        </Labeled>
      )}
      {value.freq !== 'none' && (
        <>
          <Field label={`Intervalo (em ${UNIT[value.freq]})`} keyboardType="number-pad" maxLength={3}
            value={value.interval ? String(value.interval) : ''}
            onChangeText={(v) => onChange({ ...value, interval: Number(v.replace(/\D/g, '')) })}
            onBlur={() => value.interval < 1 && onChange({ ...value, interval: 1 })} />
          {first && first !== start && <Txt variant="small" tone="muted">Primeira vez: {formatLong(first)}.</Txt>}
          {withUntil && (
            <DateField label="Termina em (opcional)" optional min={start} error={error} value={value.until ?? null} onChange={(until) => onChange({ ...value, until })} />
          )}
        </>
      )}
    </View>
  );
}

export function CategoryField({ value, onChange }: { value: string | null; onChange: (id: string | null) => void }) {
  const router = useRouter();
  const categories = useLive(() => listActive('categories', 'name COLLATE NOCASE')) ?? [];
  return (
    <Labeled label="Categoria">
      <View style={ui.wrap}>
        {categories.map((c) => (
          <Chip key={c.id} label={c.name} color={c.color} selected={c.id === value} onPress={() => onChange(c.id === value ? null : c.id)} />
        ))}
        <Chip label={categories.length ? 'Gerenciar' : 'Criar categoria'} onPress={() => router.push('/settings/categories')} />
      </View>
    </Labeled>
  );
}

export function TagsField({ value, onChange }: { value: string[]; onChange: (tags: string[]) => void }) {
  const t = useTheme();
  const [draft, setDraft] = useState('');
  const add = () => {
    const tag = draft.trim().replace(/^#/, '');
    if (tag && !value.includes(tag)) onChange([...value, tag]);
    setDraft('');
  };
  return (
    <Labeled label="Etiquetas">
      <View style={[ui.wrap, { alignItems: 'center' }]}>
        {value.map((tag) => (
          <Pressable key={tag} accessibilityRole="button" accessibilityLabel={`Remover etiqueta ${tag}`}
            onPress={() => onChange(value.filter((x) => x !== tag))}
            style={[ui.chip, { borderColor: t.line, backgroundColor: t.surface }]}>
            <Txt variant="small">#{tag}</Txt><X size={14} color={t.muted} />
          </Pressable>
        ))}
        <TextInput accessibilityLabel="Nova etiqueta" placeholder="Nova etiqueta" placeholderTextColor={t.muted}
          value={draft} onChangeText={setDraft} onSubmitEditing={add} onBlur={add} submitBehavior="submit"
          style={{ color: t.ink, minHeight: 40, minWidth: 130, fontSize: 15 }} />
      </View>
    </Labeled>
  );
}

/** Lista de horários (medicamentos podem ter vários por dia). */
export function TimesField({ value, onChange, error }: { value: string[]; onChange: (v: string[]) => void; error?: string | false }) {
  return (
    <Labeled label="Horários" error={error}>
      <View style={{ gap: space.sm }}>
        {value.map((time, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <TimeField label={`${i + 1}º horário`} value={time} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} />
            </View>
            {value.length > 1 && <Button variant="plain" icon={X} label="Remover" onPress={() => onChange(value.filter((_, j) => j !== i))} />}
          </View>
        ))}
        <Button variant="soft" icon={Plus} label="Adicionar horário" onPress={() => onChange([...value, ''])} />
      </View>
    </Labeled>
  );
}

export const validTimes = (times: TimeStr[]) =>
  times.every(isValidTime) && new Set(times).size === times.length;
