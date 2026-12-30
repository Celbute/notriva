# Segurança e privacidade

- **RLS em todas as tabelas**; chaves estrangeiras incluem `user_id`. Testado em Postgres real (`tests/supabase.test.ts`).
- O app contém só a chave pública. A chave secreta do Supabase nunca deve entrar no projeto nem em variáveis `EXPO_PUBLIC_*`.
- Sessão guardada no Keychain/Keystore.
- Um arquivo de banco por conta no aparelho; excluir a conta apaga o arquivo e os dados do servidor.
- `allowBackup` desligado no Android para que dados de saúde não vão para o backup automático do sistema.
- Nenhuma ferramenta de análise ou publicidade.

## Pendências

- O SQLite local não é cifrado pelo app; depende da proteção do aparelho. Avaliar SQLCipher.
- Bloqueio por biometria (RF060).
- LGPD: política de privacidade pública, encarregado de dados e exportação dos dados pelo titular. Dado de saúde é sensível (art. 11): obter consentimento específico antes de sincronizá-lo.
