import { useLocalSearchParams, useRouter } from 'expo-router';
import { DateField } from '@/components/fields';
import { FormScreen } from '@/components/FormScreen';
import { Field } from '@/components/ui';
import { useForm } from '@/hooks/useForm';
import { insert, update, type Input } from '@/repositories';
import { addDays, toDateStr } from '@/utils/dates';

export default function TripForm() {
  const { id = 'new' } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { form, set, missing, isNew } = useForm('trips', id, (): Input<'trips'> => {
    const today = toDateStr(new Date());
    return { name: '', destination: '', start_date: addDays(today, 7), end_date: addDays(today, 10), lodging: '', notes: '' };
  });
  const save = async () => {
    const data = { ...form!, name: form!.name.trim() };
    if (!isNew) return update('trips', id, data);
    const created = await insert('trips', data);
    // Depois de voltar, abre a lista da viagem recém-criada.
    setTimeout(() => router.push({ pathname: '/trips/[id]', params: { id: created } }), 0);
  };
  return (
    <FormScreen title={isNew ? 'Nova viagem' : 'Editar viagem'} loading={!form} missing={missing} onSave={save}
      errors={form ? {
        name: !form.name.trim() && 'Dê um nome à viagem.',
        end: form.end_date < form.start_date && 'O retorno precisa ser no dia da partida ou depois.',
      } : {}}>
      {(e) => form && (
        <>
          <Field label="Nome" value={form.name} error={e.name} autoFocus={isNew} placeholder="Ex.: férias em Natal" onChangeText={(name) => set({ name })} />
          <Field label="Destino" value={form.destination} onChangeText={(destination) => set({ destination })} />
          <DateField label="Partida" value={form.start_date} onChange={(d) => d && set({ start_date: d, end_date: form.end_date < d ? d : form.end_date })} />
          <DateField label="Retorno" min={form.start_date} value={form.end_date} error={e.end} onChange={(d) => d && set({ end_date: d })} />
          <Field label="Hospedagem" value={form.lodging} onChangeText={(lodging) => set({ lodging })} />
          <Field label="Observações" multiline value={form.notes} onChangeText={(notes) => set({ notes })} />
        </>
      )}
    </FormScreen>
  );
}
