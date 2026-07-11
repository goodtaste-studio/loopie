-- Loopie — schema inicial
-- Cómo aplicarlo: Supabase Dashboard → SQL Editor → pegar todo este archivo → Run.
-- Es seguro volver a ejecutarlo (usa "if not exists" / "on conflict do nothing").

create extension if not exists "pgcrypto";

-- ============================================================
-- PROJECTS
-- ============================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  type text not null default 'crochet' check (type in ('crochet', 'knitting')),
  status text not null default 'sin_empezar'
    check (status in ('sin_empezar', 'en_progreso', 'pausado', 'terminado', 'abandonado')),
  recipient text not null default 'para_mi'
    check (recipient in ('para_mi', 'regalo', 'encargo')),
  piece_type uuid,
  difficulty text not null default 'relajado'
    check (difficulty in ('relajado', 'concentracion')),
  progress integer not null default 0 check (progress between 0 and 100),
  cover_image_url text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists projects_user_id_idx on public.projects(user_id);

alter table public.projects enable row level security;

drop policy if exists "select own projects" on public.projects;
create policy "select own projects" on public.projects
  for select using (auth.uid() = user_id);

drop policy if exists "insert own projects" on public.projects;
create policy "insert own projects" on public.projects
  for insert with check (auth.uid() = user_id);

drop policy if exists "update own projects" on public.projects;
create policy "update own projects" on public.projects
  for update using (auth.uid() = user_id);

drop policy if exists "delete own projects" on public.projects;
create policy "delete own projects" on public.projects
  for delete using (auth.uid() = user_id);

-- ============================================================
-- CUSTOM CATEGORIES (tipos de pieza, por usuario)
-- ============================================================
create table if not exists public.custom_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create index if not exists custom_categories_user_id_idx on public.custom_categories(user_id);

alter table public.custom_categories enable row level security;

drop policy if exists "select own categories" on public.custom_categories;
create policy "select own categories" on public.custom_categories
  for select using (auth.uid() = user_id);

drop policy if exists "insert own categories" on public.custom_categories;
create policy "insert own categories" on public.custom_categories
  for insert with check (auth.uid() = user_id);

drop policy if exists "delete own categories" on public.custom_categories;
create policy "delete own categories" on public.custom_categories
  for delete using (auth.uid() = user_id);

-- projects.piece_type referencia una categoría del propio usuario.
-- Se declara después de custom_categories para poder crear la FK; on delete set null
-- porque un proyecto no debe desaparecer si se borra su categoría.
alter table public.projects
  drop constraint if exists projects_piece_type_fkey;
alter table public.projects
  add constraint projects_piece_type_fkey
  foreign key (piece_type) references public.custom_categories(id) on delete set null;

-- ============================================================
-- COUNTER SECTIONS (historial de vueltas por sección; la fila más
-- reciente de un proyecto es la sección "activa" en la app)
-- ============================================================
create table if not exists public.counter_sections (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  row_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists counter_sections_project_id_idx on public.counter_sections(project_id);

alter table public.counter_sections enable row level security;

drop policy if exists "select sections of own projects" on public.counter_sections;
create policy "select sections of own projects" on public.counter_sections
  for select using (
    exists (select 1 from public.projects
            where projects.id = counter_sections.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "insert sections for own projects" on public.counter_sections;
create policy "insert sections for own projects" on public.counter_sections
  for insert with check (
    exists (select 1 from public.projects
            where projects.id = counter_sections.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "update sections of own projects" on public.counter_sections;
create policy "update sections of own projects" on public.counter_sections
  for update using (
    exists (select 1 from public.projects
            where projects.id = counter_sections.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "delete sections of own projects" on public.counter_sections;
create policy "delete sections of own projects" on public.counter_sections
  for delete using (
    exists (select 1 from public.projects
            where projects.id = counter_sections.project_id
            and projects.user_id = auth.uid())
  );

-- ============================================================
-- DIARY ENTRIES
-- ============================================================
create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists diary_entries_project_id_idx on public.diary_entries(project_id);

alter table public.diary_entries enable row level security;

drop policy if exists "select diary of own projects" on public.diary_entries;
create policy "select diary of own projects" on public.diary_entries
  for select using (
    exists (select 1 from public.projects
            where projects.id = diary_entries.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "insert diary for own projects" on public.diary_entries;
create policy "insert diary for own projects" on public.diary_entries
  for insert with check (
    exists (select 1 from public.projects
            where projects.id = diary_entries.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "update diary of own projects" on public.diary_entries;
create policy "update diary of own projects" on public.diary_entries
  for update using (
    exists (select 1 from public.projects
            where projects.id = diary_entries.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "delete diary of own projects" on public.diary_entries;
create policy "delete diary of own projects" on public.diary_entries
  for delete using (
    exists (select 1 from public.projects
            where projects.id = diary_entries.project_id
            and projects.user_id = auth.uid())
  );

-- ============================================================
-- MATERIALS
-- ============================================================
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  brand text not null default '',
  color text not null default '',
  quantity text not null default '',
  price text not null default '',
  created_at timestamptz not null default now()
);

-- Tipo de material (hilo, agujas, ganchillo...), añadido después de la
-- tabla inicial: los materiales existentes se backfillean como 'otro'.
alter table public.materials add column if not exists type text not null default 'otro'
  check (type in ('hilo', 'agujas', 'ganchillo', 'tijeras', 'marcadores', 'otro'));

create index if not exists materials_project_id_idx on public.materials(project_id);

alter table public.materials enable row level security;

drop policy if exists "select materials of own projects" on public.materials;
create policy "select materials of own projects" on public.materials
  for select using (
    exists (select 1 from public.projects
            where projects.id = materials.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "insert materials for own projects" on public.materials;
create policy "insert materials for own projects" on public.materials
  for insert with check (
    exists (select 1 from public.projects
            where projects.id = materials.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "update materials of own projects" on public.materials;
create policy "update materials of own projects" on public.materials
  for update using (
    exists (select 1 from public.projects
            where projects.id = materials.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "delete materials of own projects" on public.materials;
create policy "delete materials of own projects" on public.materials
  for delete using (
    exists (select 1 from public.projects
            where projects.id = materials.project_id
            and projects.user_id = auth.uid())
  );

-- ============================================================
-- STORAGE: bucket público para fotos de portada
-- ============================================================
insert into storage.buckets (id, name, public)
values ('project-covers', 'project-covers', true)
on conflict (id) do nothing;

drop policy if exists "public read of cover images" on storage.objects;
create policy "public read of cover images" on storage.objects
  for select using (bucket_id = 'project-covers');

-- Convención de ruta: {user_id}/{archivo}. Cada usuaria solo puede escribir
-- dentro de su propia carpeta.
drop policy if exists "users upload own cover images" on storage.objects;
create policy "users upload own cover images" on storage.objects
  for insert with check (
    bucket_id = 'project-covers'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "users update own cover images" on storage.objects;
create policy "users update own cover images" on storage.objects
  for update using (
    bucket_id = 'project-covers'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "users delete own cover images" on storage.objects;
create policy "users delete own cover images" on storage.objects
  for delete using (
    bucket_id = 'project-covers'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- ============================================================
-- ELIMINAR CUENTA PROPIA
-- auth.users no es accesible por PostgREST, así que exponemos esta
-- función RPC con privilegios elevados para que cada usuaria pueda
-- borrar su propia fila (y, por "on delete cascade", todos sus
-- proyectos/secciones/diario/materiales/categorías).
-- ============================================================
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;
