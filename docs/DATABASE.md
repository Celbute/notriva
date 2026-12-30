# Banco de dados

`src/database/schema.ts` (SQLite) e `supabase/migrations` (Postgres) têm as mesmas tabelas; um teste compara as colunas.

**Tabelas:** categories, notes, tasks, subtasks, reminders, calendar_events, medications, consumption_records, occurrence_records, trips, trip_items. Só no aparelho: snoozes, settings. Só no servidor: profiles.

**Colunas comuns:** `id` (UUID gerado no aparelho), `created_at`, `updated_at`, `deleted_at` (exclusão lógica), `version` e `dirty` (local) / `synced_at` e `user_id` (servidor).

## Diferenças em relação à lista prevista na especificação

- **medications + supplements** viraram uma tabela com `kind`: campos, telas e histórico são iguais.
- **reminder_schedules** virou a coluna `recurrence` (JSON). As ocorrências são calculadas, não gravadas; `occurrence_records` guarda só o que foi concluído ou cancelado.
- **tags** são uma lista JSON em notas e tarefas.
- **notification_preferences** está em `settings`.
- **note_attachments, stock_movements, trip_templates, habits, habit_records, device_tokens, sync_metadata** nascem com os módulos que as usam.

## Recorrência

`{ freq, interval, weekdays?, until? }`. Dias 29 a 31 caem no último dia dos meses mais curtos. Semanas vão de domingo a sábado.

## Migrações

Local: acrescente um item a `MIGRATIONS`. **Depois da primeira publicação, congele a migração inicial como SQL fixo** (hoje ela é gerada de `COLUMNS`) e use `ALTER TABLE`. Servidor: novo arquivo em `supabase/migrations`.
