import { useLocalSearchParams, useRouter } from 'expo-router';
import { FormScreen } from '@/components/FormScreen';
import { Field } from '@/components/ui';
import { useForm } from '@/hooks/useForm';
import { insert, update } from '@/repositories';

export default function ShoppingListForm() {
  const { id = 'new' } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { form, set, missing, isNew } = useForm('shopping_lists', id, () => ({ name: '' }));
  const save = async () => {
    const data = { name: form!.name.trim() };
    if (!isNew) return update('shopping_lists', id, data);
    const created = await insert('shopping_lists', data);
    // Depois de voltar, abre a lista recém-criada.
    setTimeout(() => router.push({ pathname: '/shopping/[id]', params: { id: created } }), 0);
  };
  return (
    <FormScreen title={isNew ? 'Nova lista de compras' : 'Editar lista'} loading={!form} missing={missing} onSave={save}
      errors={form ? { name: !form.name.trim() && 'Dê um nome à lista.' } : {}}>
      {(e) => form && (
        <Field label="Nome" value={form.name} error={e.name} autoFocus={isNew} placeholder="Ex.: mercado da semana" onChangeText={(name) => set({ name })} />
      )}
    </FormScreen>
  );
}
