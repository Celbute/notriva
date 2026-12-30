import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { confirm, errorMessage, notify } from '@/utils/dialogs';
import { Button, Empty, Screen } from './ui';

/** Moldura dos formulários: carregamento, validação, salvar e excluir. */
export function FormScreen({ title, loading, missing, errors, onSave, onDelete, deleteMessage, children }: {
  title: string; loading: boolean; missing: boolean;
  /** Mensagens dos campos inválidos; vazio quando está tudo certo. */
  errors: Record<string, string | false>;
  onSave: () => Promise<unknown>; onDelete?: () => Promise<unknown>; deleteMessage?: string;
  children: (shown: Record<string, string | false>) => ReactNode;
}) {
  const router = useRouter();
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      if (router.canGoBack()) router.back(); else router.replace('/');
    } catch (e) {
      notify('Não foi possível salvar', errorMessage(e));
      setBusy(false);
    }
  };
  const save = () => {
    setTried(true);
    if (!Object.values(errors).some(Boolean)) void run(onSave);
  };

  if (missing) {
    return (
      <Screen title={title}>
        <Empty title="Este item não existe mais" text="Ele pode ter sido excluído."
          action={<Button label="Voltar ao início" onPress={() => router.replace('/')} />} />
      </Screen>
    );
  }
  return (
    <Screen title={title} footer={!loading && (
      <>
        {onDelete && (
          <Button variant="danger" label="Excluir" disabled={busy}
            onPress={() => confirm('Excluir?', deleteMessage ?? 'O item será removido do aplicativo.', 'Excluir', () => void run(onDelete))} />
        )}
        <Button label="Salvar" onPress={save} disabled={busy} style={{ flex: 1 }} />
      </>
    )}>
      {!loading && children(tried ? errors : {})}
    </Screen>
  );
}
