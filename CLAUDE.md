# NOTRIVA — orientações para desenvolvimento

- Trabalhe uma fase/módulo por vez; veja `docs/ROADMAP.md`. Nada de telas sem função nem dados fictícios.
- Regras de negócio ficam em `src/domain` (funções puras, testadas); acesso a dados em `src/repositories`; telas em `app/` só compõem.
- `buildAgenda` é a fonte única do que acontece num dia. Dashboard, Agenda e notificações dependem dela.
- Datas e horários do usuário são texto local (`AAAA-MM-DD`, `HH:MM`). Não use `Date` para aritmética de dias; use `src/utils/dates.ts`.
- Mudou uma tabela? Altere `src/database/schema.ts`, crie migração em `supabase/migrations` e mantenha RLS. `tests/supabase.test.ts` acusa divergência.
- Consumo de medicamento só é registrado por ação explícita do usuário. O app não recomenda doses.
- Instale módulos com `npx expo install`. Não crie `ios/` nem `android/`; configure em `app.json`.
- Antes de concluir: `npm run typecheck`, `npm run lint`, `npm test`.
- Interface em português do Brasil, com `accessibilityLabel` em botões de ícone e alvos de toque de 44 px ou mais.
