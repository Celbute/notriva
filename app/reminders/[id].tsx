import { useLocalSearchParams } from 'expo-router';
import { CategoryField, DateField, RecurrenceField, TimeField } from '@/components/fields';
import { FormScreen } from '@/components/FormScreen';
import { LeadHint } from '@/components/LeadHint';
import { NotificationNotice } from '@/components/NotificationNotice';
import { Choice, Field, Labeled, Txt } from '@/components/ui';
import { LEADS, PRIORITIES } from '@/constants/options';
import { describeRecurrence, NO_RECURRENCE } from '@/domain/recurrence';
import { cleanRecurrence, endError, hasUpcoming, moveStart } from '@/domain/schedule';
import { useForm } from '@/hooks/useForm';
import { useNow } from '@/hooks/useLive';
import { insert, remove, saveScheduled, type Input } from '@/repositories';
import { isValidTime, toDateStr, toTimeStr } from '@/utils/dates';

const LINKS = ['note_id', 'task_id', 'trip_id', 'event_id'] as const;

/** Próxima hora cheia: um ponto de partida sempre no futuro. */
function nextHour() {
  const d = new Date();
  d.setHours(d.getHours() + 1, 0, 0, 0);
  return { date: toDateStr(d), time: toTimeStr(d) };
}

export default function ReminderScreen() {
  const p = useLocalSearchParams<{ id: string; link?: string; linkId?: string; title?: string }>();
  const { form, set, missing, isNew } = useForm('reminders', p.id, (): Input<'reminders'> => {
    const links = { note_id: null, task_id: null, trip_id: null, event_id: null } as Record<(typeof LINKS)[number], string | null>;
    const link = LINKS.find((l) => l === p.link);
    if (link && p.linkId) links[link] = p.linkId;
    return { title: p.title ?? '', description: '', ...nextHour(), recurrence: NO_RECURRENCE, lead_minutes: 0, priority: 'medium', category_id: null, ...links };
  });

  const now = useNow();
  const over = !!form && isValidTime(form.time) && !endError(form.recurrence, form.date) && !hasUpcoming(form.recurrence, form.date, [form.time], now);
  const save = () => {
    const data = { ...form!, title: form!.title.trim(), recurrence: cleanRecurrence(form!.recurrence) };
    return isNew ? insert('reminders', data) : saveScheduled('reminders', p.id, data);
  };
  return (
    <FormScreen title={isNew ? 'Novo lembrete' : 'Lembrete'} loading={!form} missing={missing} onSave={save}
      onDelete={isNew ? undefined : () => remove('reminders', p.id)} deleteMessage="As próximas notificações deste lembrete serão canceladas."
      errors={form ? {
        title: !form.title.trim() && 'Diga do que você quer ser lembrado.',
        time: !isValidTime(form.time) && 'Use o formato HH:MM, de 00:00 a 23:59.',
        date: isNew && over && 'Este horário já passou. Escolha um momento futuro.',
        until: endError(form.recurrence, form.date),
      } : {}}>
      {(e) => form && (
        <>
          <NotificationNotice />
          <Field label="Lembrar de" value={form.title} error={e.title} autoFocus={isNew && !form.title} placeholder="Ex.: comprar pasta de dente" onChangeText={(title) => set({ title })} />
          <DateField label="Data" value={form.date} error={e.date} onChange={(date) => date && set({ date, recurrence: moveStart(form.recurrence, form.date, date) })} />
          {!isNew && over && <Txt variant="small" tone="muted">Este lembrete já passou. Para ser avisado de novo, escolha um momento futuro.</Txt>}
          <TimeField label="Horário" value={form.time} error={e.time} onChange={(time) => set({ time })} />
          <RecurrenceField error={e.until} value={form.recurrence} start={form.date} onChange={(recurrence) => set({ recurrence })} />
          {form.recurrence.freq !== 'none' && <Txt tone="muted">{describeRecurrence(form.recurrence)}</Txt>}
          <Labeled label="Avisar"><Choice options={LEADS} value={form.lead_minutes} onChange={(lead_minutes) => set({ lead_minutes })} /></Labeled>
          <LeadHint form={form} time={form.time} />
          <Labeled label="Prioridade"><Choice options={PRIORITIES} value={form.priority} onChange={(priority) => set({ priority })} /></Labeled>
          <CategoryField value={form.category_id} onChange={(category_id) => set({ category_id })} />
          <Field label="Observações" multiline value={form.description} onChangeText={(description) => set({ description })} />
        </>
      )}
    </FormScreen>
  );
}
