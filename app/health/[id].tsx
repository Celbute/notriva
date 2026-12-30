import { useLocalSearchParams } from 'expo-router';
import { DateField, RecurrenceField, TimesField, validTimes } from '@/components/fields';
import { FormScreen } from '@/components/FormScreen';
import { NotificationNotice } from '@/components/NotificationNotice';
import { Choice, Field, Labeled, Row, Section, Toggle, Txt } from '@/components/ui';
import { cleanRecurrence, endError, hasUpcoming, moveStart } from '@/domain/schedule';
import { useForm } from '@/hooks/useForm';
import { useLive, useNow } from '@/hooks/useLive';
import { insert, remove, select, update, type Input } from '@/repositories';
import type { MedicationKind } from '@/types/models';
import { formatShort, toDateStr, toTimeStr } from '@/utils/dates';

const KINDS: { value: MedicationKind; label: string }[] = [
  { value: 'medication', label: 'Medicamento' }, { value: 'supplement', label: 'Suplemento' },
];

export default function MedicationScreen() {
  const { id, kind } = useLocalSearchParams<{ id: string; kind?: string }>();
  const { form, set, missing, isNew } = useForm('medications', id, (): Input<'medications'> => ({
    kind: kind === 'supplement' ? 'supplement' : 'medication', name: '', dosage: '', unit: '', amount: '', times: ['08:00'],
    recurrence: { freq: 'daily', interval: 1 }, start_date: toDateStr(new Date()), end_date: null, notes: '', paused: false,
  }));
  const now = useNow();
  // Para medicamentos, o término fica em campo próprio.
  const rule = form && { ...form.recurrence, until: form.end_date };
  const save = () => {
    const data = { ...form!, name: form!.name.trim(), times: [...form!.times].sort(), recurrence: cleanRecurrence(form!.recurrence) };
    return isNew ? insert('medications', data) : update('medications', id, data);
  };
  return (
    <FormScreen title={isNew ? 'Novo item de saúde' : form?.name || 'Saúde'} loading={!form} missing={missing} onSave={save}
      onDelete={isNew ? undefined : () => remove('medications', id)}
      deleteMessage="Os avisos param e o item sai das listas. Para uma pausa temporária, use Suspender."
      errors={form ? {
        name: !form.name.trim() && 'Informe o nome.',
        times: !validTimes(form.times) && 'Use horários diferentes, no formato HH:MM.',
        end: endError(rule!, form.start_date)
          || (isNew && validTimes(form.times) && !hasUpcoming(rule!, form.start_date, form.times, now) && 'Todos os horários até o término já passaram.'),
      } : {}}>
      {(e) => form && (
        <>
          {isNew && <NotificationNotice />}
          <Choice options={KINDS} value={form.kind} onChange={(k) => set({ kind: k })} />
          <Field label="Nome" value={form.name} error={e.name} autoFocus={isNew} onChangeText={(name) => set({ name })} />
          <Field label="Quantidade por vez" value={form.amount} placeholder="Ex.: 1 comprimido" onChangeText={(amount) => set({ amount })} />
          <Field label="Dosagem" value={form.dosage} placeholder="Ex.: 50" onChangeText={(dosage) => set({ dosage })} />
          <Labeled label="Unidade">
            <Choice value={form.unit} onChange={(unit) => set({ unit: unit === form.unit ? '' : unit })}
              options={['mg', 'g', 'mcg', 'ml', 'gotas', 'UI'].map((u) => ({ value: u, label: u }))} />
          </Labeled>
          <TimesField value={form.times} error={e.times} onChange={(times) => set({ times })} />
          <RecurrenceField value={form.recurrence} start={form.start_date} withUntil={false} frequencies={['daily', 'weekly', 'monthly']} onChange={(recurrence) => set({ recurrence })} />
          <DateField label="Início" value={form.start_date} onChange={(d) => d && set({ start_date: d, recurrence: moveStart(form.recurrence, form.start_date, d) })} />
          <DateField label="Término (opcional)" optional min={form.start_date} value={form.end_date} error={e.end} onChange={(end_date) => set({ end_date })} />
          {!isNew && <Toggle label="Suspender" hint="Pausa os avisos sem apagar o histórico." value={form.paused} onChange={(paused) => set({ paused })} />}
          <Field label="Observações" multiline value={form.notes} onChangeText={(notes) => set({ notes })} />
          {!isNew && <History id={id} />}
        </>
      )}
    </FormScreen>
  );
}

function History({ id }: { id: string }) {
  const records = useLive(() => select('consumption_records', 'deleted_at IS NULL AND medication_id = ?', [id], 'date DESC, time DESC LIMIT 60'), [id]);
  return (
    <Section title="Histórico">
      {records?.length === 0 && <Txt tone="muted">As doses que você confirmar aparecem aqui.</Txt>}
      {records?.map((r) => (
        <Row key={r.id} title={`${formatShort(r.date)}, ${r.time}`}
          subtitle={r.status === 'taken' ? `Confirmado em ${formatShort(toDateStr(new Date(r.recorded_at)))}, ${toTimeStr(new Date(r.recorded_at))}` : 'Não tomado'} />
      ))}
    </Section>
  );
}
