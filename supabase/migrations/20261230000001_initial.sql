-- NOTRIVA — esquema inicial. Espelha src/database/schema.ts.
-- Toda linha pertence a um usuário e só ele a enxerga (RLS).
-- As chaves estrangeiras incluem user_id: impossível apontar para dado alheio.

create domain public.clock_time as text check (value ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 120),
  timezone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 60),
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$')
);

create table public.notes (
  id uuid primary key,
  title text not null default '',
  body text not null default '',
  category_id uuid,
  tags jsonb not null default '[]' check (jsonb_typeof(tags) = 'array'),
  favorite boolean not null default false,
  archived boolean not null default false
);

create table public.tasks (
  id uuid primary key,
  title text not null check (title <> ''),
  description text not null default '',
  due_date date,
  due_time public.clock_time,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  category_id uuid,
  tags jsonb not null default '[]' check (jsonb_typeof(tags) = 'array'),
  completed_at timestamptz,
  check (due_time is null or due_date is not null)
);

create table public.subtasks (
  id uuid primary key,
  task_id uuid not null,
  title text not null check (title <> ''),
  done boolean not null default false,
  position integer not null default 0
);

create table public.trips (
  id uuid primary key,
  name text not null check (name <> ''),
  destination text not null default '',
  start_date date not null,
  end_date date not null,
  lodging text not null default '',
  notes text not null default '',
  check (end_date >= start_date)
);

create table public.trip_items (
  id uuid primary key,
  trip_id uuid not null,
  name text not null check (name <> ''),
  category text not null,
  separated boolean not null default false,
  packed boolean not null default false,
  position integer not null default 0
);

create table public.calendar_events (
  id uuid primary key,
  title text not null check (title <> ''),
  description text not null default '',
  date date not null,
  time public.clock_time,
  duration_min integer not null default 60 check (duration_min >= 0),
  location text not null default '',
  notes text not null default '',
  recurrence jsonb not null check (jsonb_typeof(recurrence) = 'object'),
  lead_minutes integer not null default 0 check (lead_minutes >= 0)
);

create table public.reminders (
  id uuid primary key,
  title text not null check (title <> ''),
  description text not null default '',
  date date not null,
  time public.clock_time not null,
  recurrence jsonb not null check (jsonb_typeof(recurrence) = 'object'),
  lead_minutes integer not null default 0 check (lead_minutes >= 0),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  category_id uuid,
  note_id uuid,
  task_id uuid,
  trip_id uuid,
  event_id uuid
);

create table public.medications (
  id uuid primary key,
  kind text not null check (kind in ('medication', 'supplement')),
  name text not null check (name <> ''),
  dosage text not null default '',
  unit text not null default '',
  amount text not null default '',
  times jsonb not null check (jsonb_typeof(times) = 'array'),
  recurrence jsonb not null check (jsonb_typeof(recurrence) = 'object'),
  start_date date not null,
  end_date date,
  notes text not null default '',
  paused boolean not null default false,
  check (end_date is null or end_date >= start_date)
);

create table public.consumption_records (
  id uuid primary key,
  medication_id uuid not null,
  date date not null,
  time public.clock_time not null,
  status text not null check (status in ('taken', 'missed')),
  recorded_at timestamptz not null
);

create table public.occurrence_records (
  id uuid primary key,
  kind text not null check (kind in ('reminder', 'event')),
  ref_id uuid not null,
  date date not null,
  status text not null check (status in ('done', 'cancelled')),
  recorded_at timestamptz not null
);

-- Momento da última gravação no servidor: cursor da sincronização (Fase 2).
create function public.touch_synced_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.synced_at := clock_timestamp();
  return new;
end $$;

-- Colunas comuns, índices, RLS e políticas, iguais em todas as tabelas.
do $$
declare t text;
begin
  foreach t in array array[
    'categories', 'notes', 'tasks', 'subtasks', 'trips', 'trip_items', 'calendar_events',
    'reminders', 'medications', 'consumption_records', 'occurrence_records'
  ] loop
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

alter table public.notes add foreign key (user_id, category_id)
  references public.categories (user_id, id) on delete set null (category_id);
alter table public.tasks add foreign key (user_id, category_id)
  references public.categories (user_id, id) on delete set null (category_id);
alter table public.subtasks add foreign key (user_id, task_id)
  references public.tasks (user_id, id) on delete cascade;
alter table public.trip_items add foreign key (user_id, trip_id)
  references public.trips (user_id, id) on delete cascade;
alter table public.consumption_records add foreign key (user_id, medication_id)
  references public.medications (user_id, id) on delete cascade;
alter table public.reminders
  add foreign key (user_id, category_id) references public.categories (user_id, id) on delete set null (category_id),
  add foreign key (user_id, note_id) references public.notes (user_id, id) on delete set null (note_id),
  add foreign key (user_id, task_id) references public.tasks (user_id, id) on delete cascade,
  add foreign key (user_id, trip_id) references public.trips (user_id, id) on delete cascade,
  add foreign key (user_id, event_id) references public.calendar_events (user_id, id) on delete cascade;

create unique index on public.consumption_records (user_id, medication_id, date, time) where deleted_at is null;
create unique index on public.occurrence_records (user_id, kind, ref_id, date) where deleted_at is null;

-- Perfil: criado junto com a conta.
alter table public.profiles enable row level security;
create policy own_profile_select on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy own_profile_update on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'name', ''), 120));
  return new;
end $$;
revoke execute on function public.handle_new_user() from public;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Exclusão de conta pelo próprio usuário; o cascade leva todos os dados.
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
