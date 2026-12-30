# API (Supabase)

| Operação | Chamada |
|---|---|
| Criar conta / confirmar | `auth.signUp`, `auth.verifyOtp({ type: 'email' })` |
| Entrar / sair | `auth.signInWithPassword`, `auth.signOut` (`local` ou `global`) |
| Recuperar senha | `auth.resetPasswordForEmail`, `verifyOtp({ type: 'recovery' })`, `updateUser` |
| Excluir conta | `rpc('delete_account')`; o cascade remove todos os dados |

## E-mails com código

O app pede o **código**, não um link. No painel, em Authentication > Emails, use os modelos de `supabase/templates` (com `{{ .Token }}`) em *Confirm signup* e *Reset password*. Em produção configure um SMTP próprio: o envio padrão do Supabase é limitado e serve só para testes.

As tabelas já aceitam leitura e escrita via PostgREST sob RLS, mas o app ainda não as usa: isso é a sincronização da Fase 2.
