import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { getPermission, hasExactAlarms, requestExactAlarms, requestPermission, type PermissionState } from '@/notifications';
import { Button, Card, Txt } from './ui';

export function useNotificationStatus() {
  const [permission, setPermission] = useState<PermissionState | null>(null);
  const [exact, setExact] = useState(true);
  const refresh = () => {
    Promise.all([getPermission(), hasExactAlarms()]).then(
      ([p, e]) => { setPermission(p); setExact(e); },
      (e) => console.warn('Não foi possível ler as permissões', e),
    );
  };
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, []);
  return { permission, exact, refresh };
}

/** Só aparece quando algo impede ou atrasa os lembretes. */
export function NotificationNotice() {
  const { permission, exact, refresh } = useNotificationStatus();
  if (permission === null || permission === 'unsupported') return null;
  if (permission !== 'granted') {
    return (
      <Card>
        <Txt variant="strong">Seus lembretes ainda não podem avisar você</Txt>
        <Txt tone="muted">Permita as notificações para ser avisado de lembretes, medicamentos, compromissos e tarefas. Não enviamos publicidade.</Txt>
        <Button label={permission === 'denied' ? 'Abrir ajustes do aparelho' : 'Permitir notificações'}
          onPress={() => void (permission === 'denied' ? Linking.openSettings() : requestPermission()).then(refresh)} />
      </Card>
    );
  }
  if (!exact) {
    return (
      <Card>
        <Txt variant="strong">Os avisos podem atrasar alguns minutos</Txt>
        <Txt tone="muted">Permita alarmes exatos para recebê-los no minuto programado.</Txt>
        <Button variant="soft" label="Permitir alarmes exatos" onPress={() => void requestExactAlarms().then(refresh)} />
      </Card>
    );
  }
  return null;
}
