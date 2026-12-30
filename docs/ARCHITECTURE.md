# Arquitetura

O app é **local-first**: toda tela lê e grava no SQLite do aparelho. A rede só entra na conta (e, na Fase 2, na sincronização).

| Pasta | Papel |
|---|---|
| `app/` | Rotas do Expo Router |
| `src/components` | Interface reutilizável e campos de formulário |
| `src/domain` | Regras puras: recorrência, agenda, plano de notificações |
| `src/repositories` | Leitura e escrita; únicas a conhecer SQL |
| `src/database` | Esquema, migrações, abertura do arquivo por conta |
| `src/notifications` | Leva o plano ao sistema operacional |
| `src/services` | Supabase e autenticação |
| `src/domain/schedule.ts` | Validações de início, término e repetição usadas por todos os formulários |
| `src/domain/colors.ts` | Ajusta a cor escolhida pela pessoa até o texto ficar legível (contraste mínimo de 4,5) |
| `src/store` | Tema, preferências, sessão e resposta a notificações |

## Como os dados circulam

1. Uma tela chama um repositório, que grava e avisa a mudança (`notifyChange`).
2. As consultas `useLive` abertas se refazem.
3. As notificações são replanejadas (com espera de 600 ms para juntar mudanças).

## Decisões

- **`buildAgenda` única** para Dashboard, Agenda e notificações: não há como divergirem.
- **StyleSheet em vez de NativeWind** e **Context em vez de Zustand**: a especificação permitia ambos; evitam dependências.
- **Um arquivo de banco por conta** (`notriva-<id>.db`; visitante em `notriva.db`). No primeiro acesso, uma conta vazia adota os dados do visitante. Se a conta já tem dados, os do visitante ficam separados.
- **Conta opcional**: a Apple rejeita login obrigatório quando a função não depende dele.
- **`db` abstrato** (`src/database/core.ts`): os testes usam `node:sqlite` com o mesmo código.
