import { destroyDatabaseOf } from '@/database/client';
import { supabase } from './supabase';

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar.',
  user_already_exists: 'Já existe uma conta com este e-mail.',
  email_exists: 'Já existe uma conta com este e-mail.',
  weak_password: 'Senha fraca. Use ao menos 8 caracteres, com letras e números.',
  otp_expired: 'Código inválido ou vencido. Peça um novo.',
  same_password: 'A nova senha precisa ser diferente da atual.',
  over_email_send_rate_limit: 'Muitos e-mails enviados. Aguarde alguns minutos.',
  over_request_rate_limit: 'Muitas tentativas. Aguarde alguns minutos.',
};

function client() {
  if (!supabase) throw new Error('O serviço de contas não está configurado nesta versão.');
  return supabase;
}
function check(error: { code?: string; name?: string } | null): void {
  if (!error) return;
  if (error.name === 'AuthRetryableFetchError') throw new Error('Sem conexão. Verifique a internet e tente de novo.');
  throw new Error(MESSAGES[error.code ?? ''] ?? 'Não foi possível concluir. Tente novamente.');
}

export async function signIn(email: string, password: string) {
  check((await client().auth.signInWithPassword({ email, password })).error);
}
/** Devolve `true` se falta confirmar o e-mail com o código enviado. */
export async function signUp(name: string, email: string, password: string): Promise<boolean> {
  const { data, error } = await client().auth.signUp({ email, password, options: { data: { name } } });
  check(error);
  return !data.session;
}
export async function confirmEmail(email: string, token: string) {
  check((await client().auth.verifyOtp({ email, token, type: 'email' })).error);
}
export async function sendRecoveryCode(email: string) {
  check((await client().auth.resetPasswordForEmail(email)).error);
}
export async function verifyRecoveryCode(email: string, token: string) {
  check((await client().auth.verifyOtp({ email, token, type: 'recovery' })).error);
}
export async function setPassword(password: string) {
  check((await client().auth.updateUser({ password })).error);
}
export async function signOut(everywhere = false) {
  check((await client().auth.signOut({ scope: everywhere ? 'global' : 'local' })).error);
}
export async function deleteAccount(userId: string) {
  const { error } = await client().rpc('delete_account');
  if (error) throw new Error('Não foi possível excluir a conta. Verifique a internet e tente de novo.');
  await client().auth.signOut({ scope: 'local' });
  await destroyDatabaseOf(userId);
}
