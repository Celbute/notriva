import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { AccentPicker } from '@/components/AccentPicker';
import { NotificationNotice } from '@/components/NotificationNotice';
import { Button, Card, Choice, Field, Labeled, Row, Screen, Section, Toggle, Txt } from '@/components/ui';
import type { NotifiableKind } from '@/domain/notificationPlan';
import { saveSetting, type Settings } from '@/repositories/settings';
import { deleteAccount, signOut } from '@/services/auth';
import { supabase } from '@/services/supabase';
import { useApp } from '@/store/AppProvider';
import { confirm, errorMessage, notify } from '@/utils/dialogs';

const THEMES: { value: Settings['theme']; label: string }[] = [
  { value: 'auto', label: 'Automático' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Escuro' },
];
const KINDS: { kind: NotifiableKind; label: string }[] = [
  { kind: 'reminder', label: 'Lembretes' }, { kind: 'medication', label: 'Medicamentos e suplementos' },
  { kind: 'event', label: 'Compromissos' }, { kind: 'task', label: 'Tarefas' },
];

export default function SettingsScreen() {
  const { settings, theme: t, dark } = useApp();
  const router = useRouter();
  const [name, setName] = useState(settings.name);
  const n = settings.notifications;
  return (
    <Screen title="Configurações">
      <Account />
      <Section title="Perfil">
        <Field label="Como quer ser chamado" value={name} maxLength={60} 
          onChangeText={(v) => { setName(v); void saveSetting('name', v.trim()); }} />
      </Section>
      <Section title="Aparência">
        <Labeled label="Tema"><Choice options={THEMES} value={settings.theme} onChange={(v) => void saveSetting('theme', v)} /></Labeled>
        <Txt variant="small" tone="muted">Escolha a cor do app em cada tema. O tom é ajustado quando preciso, para o texto continuar legível.</Txt>
        <AccentPicker title="Cor no tema claro" dark={false} inUse={!dark} value={settings.accentLight} onChange={(c) => void saveSetting('accentLight', c)} />
        <AccentPicker title="Cor no tema escuro" dark inUse={dark} value={settings.accentDark} onChange={(c) => void saveSetting('accentDark', c)} />
      </Section>
      <Section title="Notificações">
        <NotificationNotice />
        <Card>
          {KINDS.map(({ kind, label }) => (
            <Toggle key={kind} label={label} value={n.enabled[kind]}
              onChange={(v) => void saveSetting('notifications', { ...n, enabled: { ...n.enabled, [kind]: v } })} />
          ))}
          <Toggle label="Ocultar detalhes de saúde" hint="Nome e dose não aparecem na notificação." value={n.hideHealthDetails}
            onChange={(v) => void saveSetting('notifications', { ...n, hideHealthDetails: v })} />
        </Card>
        <Txt variant="small" tone="muted">O sistema pode atrasar ou silenciar avisos em modo de concentração ou economia de bateria. Não dependa só do aplicativo para tratamentos críticos.</Txt>
      </Section>
      <Section title="Organização">
        <Row title="Categorias" subtitle="Nomes e cores" onPress={() => router.push('/settings/categories')} right={<ChevronRight size={20} color={t.muted} />} />
      </Section>
    </Screen>
  );
}

function Account() {
  const { user } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try { await action(); } catch (e) { notify('Não foi possível concluir', errorMessage(e)); } finally { setBusy(false); }
  };
  if (!supabase) {
    return <Section title="Conta"><Txt tone="muted">Seus dados ficam guardados neste aparelho. O serviço de contas não está configurado nesta versão.</Txt></Section>;
  }
  if (!user) {
    return (
      <Section title="Conta">
        <Txt tone="muted">Usar o NOTRIVA não exige conta. Nesta versão, seus dados ficam só neste aparelho; a sincronização virá para quem tiver conta.</Txt>
        <Button label="Entrar ou criar conta" onPress={() => router.push('/sign-in')} />
      </Section>
    );
  }
  return (
    <Section title="Conta">
      <Txt>{user.email}</Txt>
      <Txt tone="muted">Os dados ainda ficam só neste aparelho e voltam quando você entrar de novo nele.</Txt>
      <Button variant="soft" disabled={busy} label="Sair" onPress={() => void run(() => signOut())} />
      <Button variant="plain" disabled={busy} label="Sair de todos os aparelhos" onPress={() => void run(() => signOut(true))} />
      <Button variant="danger" disabled={busy} label="Excluir conta"
        onPress={() => confirm('Excluir a conta?', 'Sua conta e todos os dados dela, inclusive os deste aparelho, serão apagados de forma definitiva.', 'Excluir conta', () => void run(() => deleteAccount(user.id)))} />
    </Section>
  );
}
