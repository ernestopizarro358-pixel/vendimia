-- =====================================================================
-- Vendimia v2 — cuentas con Google, fincas con código/clave, roles y modo sin conexión.
-- Ejecutar DESPUÉS de schema.sql. Ya aplicado en el proyecto de Supabase.
-- =====================================================================

create table if not exists public.fincas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  productor text not null,
  codigo text not null unique,
  clave_hash text not null,          -- scrypt, nunca la clave en texto plano
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.miembros (
  finca_id uuid not null references public.fincas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rol text not null check (rol in ('dueno', 'campesino')),
  nombre text,
  email text,
  created_at timestamptz not null default now(),
  primary key (finca_id, user_id)
);
create unique index if not exists miembros_un_usuario_una_finca on public.miembros (user_id);

alter table public.parcelas add column if not exists finca_id uuid references public.fincas(id) on delete cascade;
alter table public.bodegas add column if not exists finca_id uuid references public.fincas(id) on delete cascade;
alter table public.eventos add column if not exists finca_id uuid references public.fincas(id) on delete cascade;
alter table public.eventos add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.eventos add column if not exists estado text not null default 'confirmado';
alter table public.eventos add column if not exists client_id text;   -- idempotencia al sincronizar sin señal
alter table public.eventos add column if not exists origen text;

do $$ begin
  alter table public.eventos add constraint eventos_estado_check check (estado in ('confirmado', 'por_revisar'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.eventos add constraint eventos_client_id_key unique (client_id);
exception when duplicate_object or duplicate_table then null; end $$;

alter table public.parcelas drop constraint if exists parcelas_nombre_key;
alter table public.bodegas drop constraint if exists bodegas_nombre_key;
create unique index if not exists parcelas_finca_nombre on public.parcelas (finca_id, nombre);
create unique index if not exists bodegas_finca_nombre on public.bodegas (finca_id, nombre);

create index if not exists parcelas_finca_idx on public.parcelas (finca_id);
create index if not exists bodegas_finca_idx on public.bodegas (finca_id);
create index if not exists eventos_finca_idx on public.eventos (finca_id, fecha desc);

-- RLS sin políticas: solo el servidor (secret key) accede a los datos.
alter table public.fincas enable row level security;
alter table public.miembros enable row level security;
