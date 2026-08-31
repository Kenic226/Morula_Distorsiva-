-- ══════════════════════════════════════════════════════════════════
-- MORULA — schema.sql
-- Script único para configurar el backend gratuito en Supabase.
--
-- CÓMO USARLO (ver DEPLOY.md para el paso a paso completo):
--   1. Crea un proyecto gratis en supabase.com
--   2. Ve a "SQL Editor" → "New query"
--   3. Pega TODO este archivo y dale "Run"
--   4. Ve a "Storage" y confirma que apareció el bucket "project-images"
--
-- Es seguro volver a correrlo (usa IF NOT EXISTS / OR REPLACE / ON
-- CONFLICT en todas partes), así que si algo falla a la mitad se
-- puede corregir y correr de nuevo sin duplicar nada.
-- ══════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Tabla: projects ──────────────────────────────────────────────
create table if not exists projects (
  id              uuid primary key default gen_random_uuid(),
  slug            text unique not null,
  title           text not null default '',
  client          text default '',
  category        text default '',
  subcategory     text default '',
  date            date,
  status          text not null default 'draft' check (status in ('draft','published','archived')),
  featured        boolean not null default false,
  order_index     integer not null default 0,
  short_description text default '',
  cover           jsonb default '{"src":"","alt":""}'::jsonb,
  context         text default '',
  challenge       text default '',
  objective       text default '',
  strategy        text default '',
  process         text default '',
  solution        text default '',
  results         text default '',
  impact          text default '',
  role            text default '',
  services        text[] default '{}',
  tools           text[] default '{}',
  technologies    text[] default '{}',
  team            text default '',
  duration        text default '',
  gallery         jsonb default '[]'::jsonb,
  links           jsonb default '{}'::jsonb,
  tags            text[] default '{}',
  seo             jsonb default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz
);

create index if not exists idx_projects_status on projects (status);
create index if not exists idx_projects_slug on projects (slug);
create index if not exists idx_projects_services on projects using gin (services);
create index if not exists idx_projects_tags on projects using gin (tags);

-- mantiene updated_at al día automáticamente en cada UPDATE
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists projects_set_updated_at on projects;
create trigger projects_set_updated_at
  before update on projects
  for each row execute function set_updated_at();

-- ── Tabla: app_settings (taxonomía de categorías/servicios, y futuras configuraciones) ──
create table if not exists app_settings (
  key   text primary key,
  value jsonb not null
);

-- ── Seguridad: RLS (Row Level Security) ─────────────────────────
-- Regla del sitio: cualquier visitante puede LEER proyectos
-- publicados; solo un usuario autenticado (el/la administrador/a
-- de Morula) puede leer borradores/archivados y puede crear, editar
-- o borrar proyectos. No hay roles intermedios — un solo tipo de
-- cuenta administra todo el portafolio.

alter table projects enable row level security;
alter table app_settings enable row level security;

drop policy if exists "public can read published projects" on projects;
create policy "public can read published projects"
  on projects for select
  using (status = 'published' and deleted_at is null);

drop policy if exists "authenticated can read all projects" on projects;
create policy "authenticated can read all projects"
  on projects for select
  to authenticated
  using (true);

drop policy if exists "authenticated can insert projects" on projects;
create policy "authenticated can insert projects"
  on projects for insert
  to authenticated
  with check (true);

drop policy if exists "authenticated can update projects" on projects;
create policy "authenticated can update projects"
  on projects for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated can delete projects" on projects;
create policy "authenticated can delete projects"
  on projects for delete
  to authenticated
  using (true);

drop policy if exists "public can read app_settings" on app_settings;
create policy "public can read app_settings"
  on app_settings for select
  using (true);

drop policy if exists "authenticated can write app_settings" on app_settings;
create policy "authenticated can write app_settings"
  on app_settings for all
  to authenticated
  using (true)
  with check (true);

-- ── Storage: bucket público para portada + galería ──────────────
insert into storage.buckets (id, name, public)
values ('project-images', 'project-images', true)
on conflict (id) do nothing;

drop policy if exists "public read project-images" on storage.objects;
create policy "public read project-images"
  on storage.objects for select
  using (bucket_id = 'project-images');

drop policy if exists "authenticated insert project-images" on storage.objects;
create policy "authenticated insert project-images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'project-images');

drop policy if exists "authenticated update project-images" on storage.objects;
create policy "authenticated update project-images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'project-images')
  with check (bucket_id = 'project-images');

drop policy if exists "authenticated delete project-images" on storage.objects;
create policy "authenticated delete project-images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'project-images');

-- ══════════════════════════════════════════════════════════════════
-- Listo. Siguiente paso: crea tu usuario administrador en
-- Authentication → Users → Add user (ver DEPLOY.md), y pega la
-- Project URL + anon key en js/config.js.
-- ══════════════════════════════════════════════════════════════════
