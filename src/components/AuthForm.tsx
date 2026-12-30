import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { errorMessage } from '@/utils/dialogs';
import { Button, Field, Screen, Txt } from './ui';

export const validEmail = (e: string) => /^\S+@\S+\.\S+$/.test(e.trim());
export const validPassword = (p: string) => p.length >= 8;

export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try { await action(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };
  return { busy, error, submit };
}

/** Fecha as telas de conta e volta para onde a pessoa estava. */
export function useLeaveAuth() {
  const router = useRouter();
  return () => { router.dismissAll(); router.replace('/'); };
}

export function AuthScreen({ title, text, action, onSubmit, disabled, form, children, extra }: {
  title: string; text: string; action: string; onSubmit: () => Promise<void>; disabled: boolean;
  form: ReturnType<typeof useSubmit>; children: ReactNode; extra?: ReactNode;
}) {
  return (
    <Screen title={title}>
      <Txt tone="muted">{text}</Txt>
      {children}
      {!!form.error && <Txt tone="danger" accessibilityLiveRegion="assertive">{form.error}</Txt>}
      <Button label={form.busy ? 'Aguarde…' : action} disabled={disabled || form.busy} onPress={() => void form.submit(onSubmit)} />
      {extra}
    </Screen>
  );
}

export const EmailField = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <Field label="E-mail" value={value} onChangeText={onChange} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
);
export const PasswordField = ({ label = 'Senha', value, onChange, fresh }: { label?: string; value: string; onChange: (v: string) => void; fresh?: boolean }) => (
  <Field label={label} value={value} onChangeText={onChange} secureTextEntry autoCapitalize="none" autoComplete={fresh ? 'new-password' : 'current-password'} hint={fresh ? 'Ao menos 8 caracteres.' : undefined} />
);
export const CodeField = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <Field label="Código recebido por e-mail" value={value} onChangeText={(v) => onChange(v.replace(/\D/g, ''))} keyboardType="number-pad" autoComplete="one-time-code" maxLength={10} />
);
