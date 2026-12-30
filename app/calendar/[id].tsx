import { useLocalSearchParams } from 'expo-router';
import { DateField, RecurrenceField, TimeField } from '@/components/fields';
import { FormScreen } from '@/components/FormScreen';
import { LeadHint } from '@/components/LeadHint';
import { LinkedReminders } from '@/components/LinkedReminders';
import { Button, Card, Choice, Field, Labeled, Toggle, Txt } from '@/components/ui';
import { DURATIONS, LEADS } from '@/constants/options';
import { NO_RECURRENCE, occursOn } from '@/domain/recurrence';
import { cleanRecurrence, endError, moveStart } from '@/domain/schedule';
import { useForm } from '@/hooks/useForm';
import { useLive } from '@/hooks/useLive';
import { insert, recordOccurrence, removeEvent, saveScheduled, select, type Input } from '@/repositories';
import { formatLong, isValidDate, isValidTime, toDateStr } from '@/utils/dates';

export default function EventScreen() {
  const { id, date } = useLocalSearchParams<{ id: string; date?: string }>();
  const valid = !!date && isValidDate(date);
  const { form, set, missing, isNew } = useForm('calendar_events', id, (): Input<'calendar_events'> => ({
    title: '', description: '', date: valid ? date : toDateStr(new Date()), time: '09:00', duration_min: 60,
    location: '', notes: '', recurrence: NO_RECURRENCE, lead_minutes: 30,
  }));
  const save = () => {
    const data = { ...form!, title: form!.title.trim(), recurrence: cleanRecurrence(form!.recurrence) };
    return isNew ? insert('calendar_events', data) : saveScheduled('calendar_events', id, data);
  };
  return (
    <FormScreen title={isNew ? 'Novo compromisso' : 'Compromisso'} loading={!form} missing={missing} onSave={save}
      onDelete={isNew ? undefined : () => removeEvent(id)}
      deleteMessage={form?.recurrence.freq === 'none' ? 'O compromisso e seus lembretes serão excluídos.' : 'Toda a série e seus lembretes serão excluídos.'}
      errors={form ? {
        title: !form.title.trim() && 'Dê um título ao compromisso.',
        time: form.time !== null && !isValidTime(form.time) && 'Use o formato HH:MM, de 00:00 a 23:59.',
        until: endError(form.recurrence, form.date),
      } : {}}>
      {(e) => form && (
        <>
          {!isNew && valid && occursOn(form.recurrence, form.date, date) && <Occurrence id={id} date={date} recurring={form.recurrence.freq !== 'none'} />}
          <Field label="Título" value={form.title} error={e.title} autoFocus={isNew} placeholder="Ex.: consulta com dentista" onChangeText={(title) => set({ title })} />
          <DateField label="Data" value={form.date} onChange={(d) => d && set({ date: d, recurrence: moveStart(form.recurrence, form.date, d) })} />
          <Toggle label="Dia inteiro" hint="Sem horário, não há notificação." value={form.time === null} onChange={(all) => set({ time: all ? null : '09:00' })} />
          {form.time !== null && (
            <>
              <TimeField label="Horário" value={form.time} error={e.time} onChange={(time) => set({ time })} />
              <Labeled label="Duração"><Choice options={DURATIONS} value={form.duration_min} onChange={(duration_min) => set({ duration_min })} /></Labeled>
              <Labeled label="Avisar"><Choice options={LEADS} value={form.lead_minutes} onChange={(lead_minutes) => set({ lead_minutes })} /></Labeled>
              <LeadHint form={form} time={form.time} />
            </>
          )}
          <Field label="Local" value={form.location} onChangeText={(location) => set({ location })} />
          <RecurrenceField error={e.until} value={form.recurrence} start={form.date} onChange={(recurrence) => set({ recurrence })} />
          <Field label="Descrição" multiline value={form.description} onChangeText={(description) => set({ description })} />
          <Field label="Observações" multiline value={form.notes} onChangeText={(notes) => set({ notes })} />
          {!isNew && <LinkedReminders link="event_id" id={id} title={form.title} />}
        </>
      )}
    </FormScreen>
  );
}

function Occurrence({ id, date, recurring }: { id: string; date: string; recurring: boolean }) {
  const record = useLive(
    () => select('occurrence_records', "deleted_at IS NULL AND kind = 'event' AND ref_id = ? AND date = ?", [id, date]).then((r) => r[0] ?? null),
    [id, date],
  );
  if (record === undefined) return null;
  const mark = (status: 'done' | 'cancelled' | null) => void recordOccurrence('event', id, date, status);
  return (
    <Card>
      <Txt variant="strong">{formatLong(date)}{record ? (record.status === 'done' ? ': concluído' : ': cancelado') : ''}</Txt>
      {recurring && <Txt variant="small" tone="muted">Vale só para este dia; o restante da série não muda.</Txt>}
      {record ? <Button variant="soft" label="Desfazer" onPress={() => mark(null)} /> : (
        <>
          <Button variant="soft" label="Marcar como concluído" onPress={() => mark('done')} />
          <Button variant="danger" label="Cancelar compromisso" onPress={() => mark('cancelled')} />
        </>
      )}
    </Card>
  );
}
