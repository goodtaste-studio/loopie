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
  type text not null default 'crochet' check (type in ('crochet', 'knitting')),
  -- 'archivado' es distinto de 'abandonado': abandonado = proyecto dejado
  -- a medias; archivado = guardado fuera de vista sin implicar que se dejó
  -- de querer terminar (acción "Archivar" de P2). Ver migración más abajo
  -- para bases de datos creadas antes de que este valor existiera.
  status text not null default 'sin_empezar'
    check (status in ('sin_empezar', 'en_progreso', 'pausado', 'terminado', 'abandonado', 'archivado')),
  recipient text not null default 'para_mi'
    check (recipient in ('para_mi', 'regalo', 'encargo')),
  piece_type uuid,
  difficulty text not null default 'relajado'
    check (difficulty in ('relajado', 'concentracion')),
  -- El progreso real vive derivado de counter_sections/target_count (ver
  -- unit_label/target_count más abajo), calculado en el cliente
  -- (ProjectCard, P2, ShareCardModal) — este campo manual 0-100 existió
  -- antes de ese modelo, quedó congelado sin que nada lo escribiera desde
  -- que se quitó el slider de P2, y se eliminó (ver migración más abajo
  -- para bases de datos creadas antes de este cambio).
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

-- Objetivo de conteo (opcional): generaliza el contador de vueltas
-- existente en vez de crear un sistema paralelo. `unit_label` es la
-- etiqueta libre que se muestra junto al número ("fila", "cuadro",
-- "vuelta"...); `target_count` es el total buscado. El "actual" de la
-- fracción sigue siendo counter_sections.row_count de la sección activa
-- (la más reciente) — no se guarda por separado aquí.
alter table public.projects add column if not exists unit_label text not null default 'fila';
alter table public.projects add column if not exists target_count integer;

-- Cuenta continua del Contador (P3): `current_count` es la cuenta viva del
-- proyecto ("fila" en el handoff) — ya no vive derivada de la última fila
-- de counter_sections, es la fuente directa de progreso en P1/P2/Compartir.
-- `section_start` marca dónde empezó el tramo abierto actual; "Guardar
-- sección" registra un checkpoint en counter_sections (ver más abajo) y
-- mueve este marcador, sin resetear current_count.
alter table public.projects add column if not exists current_count integer not null default 0;
alter table public.projects add column if not exists section_start integer not null default 0;

-- Actividad real del proyecto (para "hace 2h" / "ayer" / etc. en la lista),
-- distinta de created_at. Se actualiza en cada edición directa del
-- proyecto (nombre, estado, progreso...) desde la app (ver toRow() en
-- src/lib/api/projects.js) y, vía trigger, en cada mutación de sus tablas
-- hijas (contador, diario, materiales) más abajo.
alter table public.projects add column if not exists last_activity_at timestamptz not null default now();

-- ============================================================
-- CUSTOM CATEGORIES (tipos de pieza, por usuario)
-- ============================================================
create table if not exists public.custom_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- Color elegido a mano por la usuaria para categorías sin color de fábrica
-- (Manta, Amigurumi, o cualquiera creada por ella). Nunca hex libre: el
-- check limita a los 4 colores de categoría (tomato/cobalt/mango/pine) —
-- lima, lavanda, tinta y hueso están reservados a otros roles (CTA único,
-- estado "pausado", texto/base) y nunca son un color de categoría. null =
-- tratamiento neutro (sin selección). Jersey/Top-cardigan/Bolso/Accesorio
-- ignoran esta columna en la UI — su color es fijo por nombre, no editable.
alter table public.custom_categories add column if not exists color text;
alter table public.custom_categories drop constraint if exists custom_categories_color_check;
alter table public.custom_categories add constraint custom_categories_color_check
  check (color is null or color in ('tomato', 'cobalt', 'mango', 'pine'));

-- Una categoría por nombre y por usuaria (no global: dos cuentas distintas
-- pueden tener cada una su propia "Bufanda"). Sin esto, dos inserciones
-- concurrentes para la misma cuenta (ej. el doble-montaje de efectos de
-- StrictMode en desarrollo) podían crear filas duplicadas — ver
-- seedDefaults/addPieceType en src/hooks/usePieceTypes.js, que ahora usan
-- upsert con onConflict apoyándose en esta constraint.
alter table public.custom_categories drop constraint if exists custom_categories_user_id_name_key;
alter table public.custom_categories add constraint custom_categories_user_id_name_key
  unique (user_id, name);

create index if not exists custom_categories_user_id_idx on public.custom_categories(user_id);

alter table public.custom_categories enable row level security;

drop policy if exists "select own categories" on public.custom_categories;
create policy "select own categories" on public.custom_categories
  for select using (auth.uid() = user_id);

drop policy if exists "insert own categories" on public.custom_categories;
create policy "insert own categories" on public.custom_categories
  for insert with check (auth.uid() = user_id);

drop policy if exists "update own categories" on public.custom_categories;
create policy "update own categories" on public.custom_categories
  for update using (auth.uid() = user_id);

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
-- MIGRACIÓN: Suéter/Bufanda/Gorro → Jersey/Accesorio (categorías de
-- fábrica reales, ver CATEGORY_COLOR_BY_NAME en src/data/pieceTypes.js) +
-- alta de Top/cardigan y Bolso. Idempotente (los "not exists"/"where"
-- hacen que volver a correr esto no cambie nada si ya se aplicó, y en un
-- proyecto Supabase nuevo simplemente no encuentra filas que tocar).
-- ============================================================

-- Suéter → Jersey: mismo id de fila, los proyectos que ya apuntaban a ella
-- quedan intactos sin tocar ningún FK.
update public.custom_categories t
set name = 'Jersey'
where t.name = 'Suéter'
  and not exists (
    select 1 from public.custom_categories c2
    where c2.user_id = t.user_id and c2.name = 'Jersey' and c2.id <> t.id
  );

-- Bufanda + Gorro → Accesorio. Si una cuenta tiene las dos, "Bufanda" queda
-- como fila canónica: los proyectos de "Gorro" se reapuntan hacia ella y
-- "Gorro" se borra. Si solo tiene una de las dos, esa se renombra directo.
update public.projects p
set piece_type = bufanda.id
from public.custom_categories gorro
join public.custom_categories bufanda
  on bufanda.user_id = gorro.user_id and bufanda.name = 'Bufanda'
where gorro.name = 'Gorro'
  and p.piece_type = gorro.id;

delete from public.custom_categories gorro
using public.custom_categories bufanda
where gorro.name = 'Gorro'
  and bufanda.user_id = gorro.user_id
  and bufanda.name = 'Bufanda';

update public.custom_categories t
set name = 'Accesorio'
where t.name = 'Gorro'
  and not exists (
    select 1 from public.custom_categories c2
    where c2.user_id = t.user_id and c2.name = 'Accesorio' and c2.id <> t.id
  );

update public.custom_categories t
set name = 'Accesorio'
where t.name = 'Bufanda'
  and not exists (
    select 1 from public.custom_categories c2
    where c2.user_id = t.user_id and c2.name = 'Accesorio' and c2.id <> t.id
  );

-- Top/cardigan y Bolso: nuevas categorías de fábrica seleccionables,
-- backfill para cuentas que ya existen (las cuentas nuevas las reciben del
-- seed actualizado en DEFAULT_PIECE_TYPE_NAMES).
insert into public.custom_categories (user_id, name)
select distinct user_id, 'Top/cardigan'
from public.custom_categories existing
where not exists (
  select 1 from public.custom_categories c2
  where c2.user_id = existing.user_id and c2.name = 'Top/cardigan'
);

insert into public.custom_categories (user_id, name)
select distinct user_id, 'Bolso'
from public.custom_categories existing
where not exists (
  select 1 from public.custom_categories c2
  where c2.user_id = existing.user_id and c2.name = 'Bolso'
);

-- ============================================================
-- COUNTER SECTIONS (checkpoints "Guardar sección" del Contador — P3):
-- cada fila es un tramo cerrado {from_count, to_count} sobre la cuenta
-- continua de projects.current_count. No son contadores independientes:
-- guardar una sección no reinicia la cuenta, solo marca dónde terminó un
-- tramo y dónde empieza el siguiente (projects.section_start).
-- ============================================================
create table if not exists public.counter_sections (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  from_count integer not null default 0,
  to_count integer not null default 0,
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

-- Nombre opcional para diferenciar secciones guardadas ("Manga", "Cuello"...)
-- del "Sección {n}" genérico que se calculaba solo por posición en la
-- lista. Null = sigue mostrando el nombre genérico.
alter table public.counter_sections add column if not exists name text;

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
-- DIARY PHOTOS — cero o varias fotos por entrada del Diario
-- (handoff "Diario fotográfico"). Fila por foto, no columna array: mismo
-- criterio relacional que counter_sections/materials en vez de jsonb.
-- No hay policy de update: una foto no se edita, solo se añade o se
-- borra (quitar una en el compositor antes de guardar es solo estado
-- local hasta el submit).
-- ============================================================
create table if not exists public.diary_photos (
  id uuid primary key default gen_random_uuid(),
  diary_entry_id uuid not null references public.diary_entries(id) on delete cascade,
  url text not null,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists diary_photos_entry_id_idx on public.diary_photos(diary_entry_id);

alter table public.diary_photos enable row level security;

drop policy if exists "select photos of own diary entries" on public.diary_photos;
create policy "select photos of own diary entries" on public.diary_photos
  for select using (
    exists (select 1 from public.diary_entries
            join public.projects on projects.id = diary_entries.project_id
            where diary_entries.id = diary_photos.diary_entry_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "insert photos for own diary entries" on public.diary_photos;
create policy "insert photos for own diary entries" on public.diary_photos
  for insert with check (
    exists (select 1 from public.diary_entries
            join public.projects on projects.id = diary_entries.project_id
            where diary_entries.id = diary_photos.diary_entry_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "delete photos of own diary entries" on public.diary_photos;
create policy "delete photos of own diary entries" on public.diary_photos
  for delete using (
    exists (select 1 from public.diary_entries
            join public.projects on projects.id = diary_entries.project_id
            where diary_entries.id = diary_photos.diary_entry_id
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

-- "Conseguido" (checkbox de Materiales): antes era `useState` local del
-- componente y se perdía al recargar la página — ahora persiste por fila.
alter table public.materials add column if not exists acquired boolean not null default false;

-- Cantidad y precio vivían como texto libre: sin poder sumar, ordenar, ni
-- validar formato ("diez" era tan válido como "10"). Migran a numeric.
-- El USING intenta parsear cada valor existente; lo que no sea un número
-- limpio (una nota tipo "un par" o "10€ aprox") se pierde a null en vez de
-- romper la migración — no había forma de recuperar esos casos con
-- garantías. Sin default ni not null: la ausencia de dato es null, no 0.
alter table public.materials
  alter column quantity drop default,
  alter column quantity type numeric using (
    case when quantity ~ '^-?[0-9]+(\.[0-9]+)?$' then quantity::numeric else null end
  ),
  alter column quantity drop not null,
  alter column price drop default,
  alter column price type numeric using (
    case when price ~ '^-?[0-9]+(\.[0-9]+)?$' then price::numeric else null end
  ),
  alter column price drop not null;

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
-- ACTIVIDAD: mantiene projects.last_activity_at al día cuando cambia
-- cualquiera de sus tablas hijas (contador, diario, materiales), sin
-- depender de que cada llamada desde la app se acuerde de tocarlo.
-- ============================================================
create or replace function public.touch_project_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_project_id uuid;
begin
  if tg_op = 'DELETE' then
    target_project_id := old.project_id;
  else
    target_project_id := new.project_id;
  end if;
  update public.projects set last_activity_at = now() where id = target_project_id;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists touch_activity_on_counter_sections on public.counter_sections;
create trigger touch_activity_on_counter_sections
  after insert or update or delete on public.counter_sections
  for each row execute function public.touch_project_activity();

drop trigger if exists touch_activity_on_diary_entries on public.diary_entries;
create trigger touch_activity_on_diary_entries
  after insert or update or delete on public.diary_entries
  for each row execute function public.touch_project_activity();

drop trigger if exists touch_activity_on_materials on public.materials;
create trigger touch_activity_on_materials
  after insert or update or delete on public.materials
  for each row execute function public.touch_project_activity();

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
-- STORAGE: bucket público para fotos del Diario (mismo patrón que
-- project-covers) — sin policy de update, una foto subida no se
-- reemplaza, se borra y se sube otra.
-- ============================================================
insert into storage.buckets (id, name, public)
values ('diary-photos', 'diary-photos', true)
on conflict (id) do nothing;

drop policy if exists "public read of diary photos" on storage.objects;
create policy "public read of diary photos" on storage.objects
  for select using (bucket_id = 'diary-photos');

drop policy if exists "users upload own diary photos" on storage.objects;
create policy "users upload own diary photos" on storage.objects
  for insert with check (
    bucket_id = 'diary-photos'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "users delete own diary photos" on storage.objects;
create policy "users delete own diary photos" on storage.objects
  for delete using (
    bucket_id = 'diary-photos'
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

-- ============================================================
-- MIGRACIÓN: añadir 'archivado' como valor válido de projects.status
-- (P2 · acción "Archivar", distinta de "abandonado"). El "create table if
-- not exists" de arriba no toca una tabla que ya existe, así que en una
-- base de datos existente hace falta este ALTER. Seguro de re-ejecutar.
-- ============================================================
alter table public.projects drop constraint if exists projects_status_check;
alter table public.projects add constraint projects_status_check
  check (status in ('sin_empezar', 'en_progreso', 'pausado', 'terminado', 'abandonado', 'archivado'));

-- ============================================================
-- MIGRACIÓN: eliminar projects.progress (campo manual 0-100, congelado —
-- nada lo escribía desde que se quitó el slider de P2). El progreso real
-- se calcula en el cliente desde counter_sections/target_count. Seguro de
-- re-ejecutar.
-- ============================================================
alter table public.projects drop column if exists progress;

-- ============================================================
-- MIGRACIÓN: eliminar projects.description (round-trip completo en la API
-- pero sin ningún campo en la UI para verla o editarla — huérfana desde
-- que se creó). Seguro de re-ejecutar.
-- ============================================================
alter table public.projects drop column if exists description;

-- ============================================================
-- MIGRACIÓN: Contador (P3) — cuenta continua por proyecto.
--
-- 1. projects.current_count / section_start: nuevos si la base es
--    anterior a esta migración (el "create table if not exists" de arriba
--    no toca una tabla que ya existe).
--
-- 2. counter_sections cambia de forma: pasa de "contador independiente
--    por sección" (name + row_count, se reiniciaba a 0 en cada sección
--    nueva) a "checkpoint sobre la cuenta continua" (from_count–to_count).
--    Los dos modelos son incompatibles — una fila vieja (name, row_count)
--    no tiene un from/to que se pueda inferir con sentido. Como
--    consecuencia, ESTA MIGRACIÓN BORRA las filas existentes de
--    counter_sections antes de cambiar su forma. Si tienes historial de
--    secciones real que te importa conservar, dímelo antes de ejecutar
--    esto — con los datos de prueba de esta sesión no hay nada que perder,
--    pero es tu base de datos y quiero que lo decidas tú.
--
-- Seguro de re-ejecutar (salvo, por diseño, el borrado del punto 2, que
-- solo tiene efecto la primera vez que corre sobre datos del modelo viejo).
-- ============================================================
alter table public.projects add column if not exists current_count integer not null default 0;
alter table public.projects add column if not exists section_start integer not null default 0;

delete from public.counter_sections;
alter table public.counter_sections drop column if exists name;
alter table public.counter_sections drop column if exists row_count;
alter table public.counter_sections add column if not exists from_count integer not null default 0;
alter table public.counter_sections add column if not exists to_count integer not null default 0;

-- ============================================================
-- COUNTER ACTIVITY DAYS: registro mínimo append-only de "hubo actividad
-- de contador este día" — una fila por proyecto y día, no un log por
-- toque. Sustituye a counter_sections/diary_entries/materials como fuente
-- de "días trabajados": esas tablas dependían de hábitos de guardado que
-- no son diarios (ver nota en ProjectDetailPage.jsx). Cada +1/-1/deshacer/
-- reiniciar hace un upsert idempotente (ON CONFLICT DO NOTHING vía
-- ignoreDuplicates) — solo el primer toque del día escribe de verdad.
-- Sin backfill: los proyectos existentes empiezan a contar desde que se
-- despliegue esto, no hay usuarias reales cuyo historial preservar.
-- ============================================================
create table if not exists public.counter_activity_days (
  project_id uuid not null references public.projects(id) on delete cascade,
  activity_date date not null,
  primary key (project_id, activity_date)
);

alter table public.counter_activity_days enable row level security;

drop policy if exists "select activity days of own projects" on public.counter_activity_days;
create policy "select activity days of own projects" on public.counter_activity_days
  for select using (
    exists (select 1 from public.projects
            where projects.id = counter_activity_days.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "insert activity days for own projects" on public.counter_activity_days;
create policy "insert activity days for own projects" on public.counter_activity_days
  for insert with check (
    exists (select 1 from public.projects
            where projects.id = counter_activity_days.project_id
            and projects.user_id = auth.uid())
  );

-- ============================================================
-- MIGRACIÓN: política de borrado para counter_activity_days — "Reiniciar"
-- en el Contador ahora borra también el historial de días trabajados
-- (ver deleteCounterActivityDays en src/lib/api/counterActivity.js), lo
-- que necesita permiso de delete que no existía cuando se creó la tabla.
-- Seguro de re-ejecutar.
-- ============================================================
drop policy if exists "delete activity days of own projects" on public.counter_activity_days;
create policy "delete activity days of own projects" on public.counter_activity_days
  for delete using (
    exists (select 1 from public.projects
            where projects.id = counter_activity_days.project_id
            and projects.user_id = auth.uid())
  );

-- ============================================================
-- MIGRACIÓN: Cronómetro en Contador (handoff "Loopie Cronometro y
-- Preferencias").
--
-- 1. projects.time_spent_seconds: acumulado total de tiempo cronometrado
--    por proyecto — mutable, se sobrescribe en cada snapshot (igual que
--    current_count), no es un log por sesión.
--
-- 2. user_preferences: una fila por usuaria, hoy solo con el toggle de
--    "cronómetro en el contador" (apagado por defecto — la AUSENCIA de
--    fila ya se lee como false en el cliente, no hace falta seed). Vive
--    a nivel de cuenta, no de proyecto ni de dispositivo, para que
--    aplique igual a invitadas (auth anónima) y a cuentas reales.
--
-- Seguro de re-ejecutar.
-- ============================================================
alter table public.projects add column if not exists time_spent_seconds integer not null default 0;

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  timer_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

drop policy if exists "select own preferences" on public.user_preferences;
create policy "select own preferences" on public.user_preferences
  for select using (user_id = auth.uid());

drop policy if exists "insert own preferences" on public.user_preferences;
create policy "insert own preferences" on public.user_preferences
  for insert with check (user_id = auth.uid());

drop policy if exists "update own preferences" on public.user_preferences;
create policy "update own preferences" on public.user_preferences
  for update using (user_id = auth.uid());

-- ============================================================
-- MIGRACIÓN: Patrón + diseñadora/marca (Ficha del proyecto) y referencia
-- de color + gramos por ovillo (Materiales) — handoff "Dos añadidos
-- pequeños". Texto libre y numérico opcional, sin lógica de búsqueda ni
-- agrupación todavía (solo se guardan los datos por ahora).
-- Seguro de re-ejecutar.
-- ============================================================
alter table public.projects add column if not exists pattern_name text not null default '';
alter table public.projects add column if not exists designer text not null default '';

alter table public.materials add column if not exists color_reference text not null default '';
alter table public.materials add column if not exists grams_per_skein numeric;

-- ============================================================
-- NOTES ("Apuntes") — handoff "Ficha · Apuntes integrados (propuesta 1c)".
-- Sustituye a Diario: vive embebido en la Ficha del proyecto, no en
-- pantalla propia. Un apunte necesita al menos texto o foto (se valida en
-- el cliente, no aquí, igual que el resto de formularios de esta app) y
-- admite como máximo 1 foto — a diferencia de diary_photos (0 a N por
-- entrada), por eso photo_url vive en la propia fila en vez de en una
-- tabla aparte.
--
-- `section_id` referencia una sección guardada del contador del mismo
-- proyecto; `on delete set null` implementa directamente la regla del
-- handoff ("si se borra una sección, sus apuntes pasan a sin sección, no
-- se borran") sin lógica aparte en la app.
-- ============================================================
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  text text,
  photo_url text,
  section_id uuid references public.counter_sections(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists notes_project_id_idx on public.notes(project_id);

alter table public.notes enable row level security;

drop policy if exists "select notes of own projects" on public.notes;
create policy "select notes of own projects" on public.notes
  for select using (
    exists (select 1 from public.projects
            where projects.id = notes.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "insert notes for own projects" on public.notes;
create policy "insert notes for own projects" on public.notes
  for insert with check (
    exists (select 1 from public.projects
            where projects.id = notes.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "update notes of own projects" on public.notes;
create policy "update notes of own projects" on public.notes
  for update using (
    exists (select 1 from public.projects
            where projects.id = notes.project_id
            and projects.user_id = auth.uid())
  );

drop policy if exists "delete notes of own projects" on public.notes;
create policy "delete notes of own projects" on public.notes
  for delete using (
    exists (select 1 from public.projects
            where projects.id = notes.project_id
            and projects.user_id = auth.uid())
  );

-- ============================================================
-- MIGRACIÓN DE DATOS: Diario → Apuntes, una sola vez. Por cada entrada de
-- diary_entries crea un note con el mismo texto y, si tenía fotos, la
-- primera por `position` (decisión tomada con datos reales de producción:
-- 5 entradas, 6 fotos en total, ninguna con más de 3 — se pierden 3 fotos
-- sobrantes de un total de 6, el texto se conserva íntegro en las 5).
-- diary_entries/diary_photos NO se borran aquí: quedan como copia de
-- seguridad hasta confirmar que Apuntes se ve bien en producción. La
-- guarda `where not exists` hace esta migración segura de re-ejecutar
-- (usa project_id + created_at, que identifican la entrada de origen de
-- forma práctica: created_at es un timestamptz con precisión de
-- microsegundos, no una fecha truncada).
-- ============================================================
insert into public.notes (project_id, text, photo_url, created_at)
select
  de.project_id,
  de.content,
  (
    select dp.url from public.diary_photos dp
    where dp.diary_entry_id = de.id
    order by dp.position asc
    limit 1
  ),
  de.created_at
from public.diary_entries de
where not exists (
  select 1 from public.notes n
  where n.project_id = de.project_id and n.created_at = de.created_at
);
