-- Listas de compras. Mesmas colunas comuns, RLS e políticas da migração inicial.

create table public.shopping_lists (
  id uuid primary key,
  name text not null check (name <> '')
);

create table public.shopping_items (
  id uuid primary key,
  list_id uuid not null,
  name text not null check (name <> ''),
  quantity text not null default '',
  bought boolean not null default false,
  position integer not null default 0
);

do $$
declare t text;
begin
  foreach t in array array['shopping_lists', 'shopping_items'] loop
    execute format('alter table public.%I
      add column user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
      add column created_at timestamptz not null default now(),
      add column updated_at timestamptz not null default now(),
      add column deleted_at timestamptz,
      add column version integer not null default 1,
      add column synced_at timestamptz not null default now(),
      add constraint %I unique (user_id, id)', t, t || '_owner_key');
    execute format('create index on public.%I (user_id, synced_at)', t);
    execute format('create trigger touch_synced_at before insert or update on public.%I
      for each row execute function public.touch_synced_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy owner_all on public.%I for all to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

alter table public.shopping_items add foreign key (user_id, list_id)
  references public.shopping_lists (user_id, id) on delete cascade;
