# NOTRIVA

**Organize. Lembre. Realize.** Organização pessoal para Android e iOS: anotações, tarefas, lembretes, agenda, medicamentos, viagens e compras. React Native + Expo + TypeScript + SQLite, com Supabase para contas.

## Rodar

```bash
npm install
npm start
```

Requer Node 22+. O app funciona sem conta e sem internet. Para testar notificações use um aparelho ou emulador; a versão web existe só para desenvolver a interface.

## Contas (opcional)

1. Crie um projeto no Supabase e copie `.env.example` para `.env.local`, com a URL e a chave **pública**.
2. Aplique o banco: `npx supabase link` e `npx supabase db push`.
3. Configure os e-mails com código: veja [docs/API.md](docs/API.md).

## Verificar

| Comando | O que faz |
|---|---|
| `npm run typecheck` | Tipos |
| `npm run lint` | Lint |
| `npm test` | Regras, banco local, isolamento de contas e RLS em Postgres real |

Situação de cada requisito: [docs/ROADMAP.md](docs/ROADMAP.md). Visão técnica: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Gerar o APK: [docs/DISTRIBUTION.md](docs/DISTRIBUTION.md).
