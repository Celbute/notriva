import { useState } from 'react';
import { AuthScreen, CodeField, EmailField, PasswordField, useLeaveAuth, useSubmit, validEmail, validPassword } from '@/components/AuthForm';
import { Field } from '@/components/ui';
import { confirmEmail, signUp } from '@/services/auth';

export default function SignUp() {
  const leave = useLeaveAuth();
  const form = useSubmit();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <AuthScreen title="Confirmar e-mail" form={form} action="Confirmar" disabled={code.length < 6}
        text={`Se ${email.trim()} ainda não tiver conta, você receberá um código. Digite-o aqui.`}
        onSubmit={async () => { await confirmEmail(email.trim(), code); leave(); }}>
        <CodeField value={code} onChange={setCode} />
      </AuthScreen>
    );
  }
  return (
    <AuthScreen title="Criar conta" form={form} action="Criar conta" disabled={!name.trim() || !validEmail(email) || !validPassword(password)}
      text="O que já existe neste aparelho passa a pertencer à sua conta."
      onSubmit={async () => { if (await signUp(name.trim(), email.trim(), password)) setConfirming(true); else leave(); }}>
      <Field label="Nome" value={name} onChangeText={setName} autoComplete="name" maxLength={60} />
      <EmailField value={email} onChange={setEmail} />
      <PasswordField fresh value={password} onChange={setPassword} />
    </AuthScreen>
  );
}
