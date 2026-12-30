import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AuthScreen, EmailField, PasswordField, useLeaveAuth, useSubmit, validEmail } from '@/components/AuthForm';
import { Button } from '@/components/ui';
import { signIn } from '@/services/auth';

export default function SignIn() {
  const router = useRouter();
  const leave = useLeaveAuth();
  const form = useSubmit();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  return (
    <AuthScreen title="Entrar" form={form} action="Entrar" disabled={!validEmail(email) || !password}
      text="No primeiro acesso, o que já existe neste aparelho passa a pertencer à sua conta."
      onSubmit={async () => { await signIn(email.trim(), password); leave(); }}
      extra={
        <>
          <Button variant="soft" label="Criar conta" onPress={() => router.push('/sign-up')} />
          <Button variant="plain" label="Esqueci a senha" onPress={() => router.push('/recover')} />
        </>
      }>
      <EmailField value={email} onChange={setEmail} />
      <PasswordField value={password} onChange={setPassword} />
    </AuthScreen>
  );
}
