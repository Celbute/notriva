import { useState } from 'react';
import { AuthScreen, CodeField, EmailField, PasswordField, useLeaveAuth, useSubmit, validEmail, validPassword } from '@/components/AuthForm';
import { sendRecoveryCode, setPassword as savePassword, verifyRecoveryCode } from '@/services/auth';

export default function Recover() {
  const leave = useLeaveAuth();
  const form = useSubmit();
  const [step, setStep] = useState<'email' | 'code' | 'password'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');

  if (step === 'email') {
    return (
      <AuthScreen title="Recuperar acesso" form={form} action="Enviar código" disabled={!validEmail(email)} text="Enviaremos um código para o seu e-mail."
        onSubmit={async () => { await sendRecoveryCode(email.trim()); setStep('code'); }}>
        <EmailField value={email} onChange={setEmail} />
      </AuthScreen>
    );
  }
  if (step === 'code') {
    return (
      <AuthScreen title="Recuperar acesso" form={form} action="Continuar" disabled={code.length < 6}
        text={`Se houver uma conta para ${email.trim()}, o código chegará em instantes.`}
        onSubmit={async () => { await verifyRecoveryCode(email.trim(), code); setStep('password'); }}>
        <CodeField value={code} onChange={setCode} />
      </AuthScreen>
    );
  }
  return (
    <AuthScreen title="Nova senha" form={form} action="Salvar senha" disabled={!validPassword(password)} text="Escolha uma nova senha para a sua conta."
      onSubmit={async () => { await savePassword(password); leave(); }}>
      <PasswordField fresh label="Nova senha" value={password} onChange={setPassword} />
    </AuthScreen>
  );
}
