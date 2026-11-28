-- =====================================================================
-- Vendimia — esquema + datos de ejemplo
-- Pegar completo en Supabase → SQL Editor → Run.
-- Es idempotente: crea las tablas si no existen y siembra datos solo si
-- la tabla de parcelas está vacía.
-- =====================================================================

create extension if not exists pgcrypto;

create table if not exists public.parcelas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  hectareas numeric,
  cajas_estimadas numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.bodegas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  fecha_entrega_acordada date,
  cajas_comprometidas numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  fecha date not null default current_date,
  tipo text not null check (tipo in ('cosecha', 'entrega', 'perdida', 'nota')),
  parcela_id uuid references public.parcelas(id) on delete set null,
  bodega_id uuid references public.bodegas(id) on delete set null,
  cajas numeric,
  kilos numeric,
  causa text check (causa is null or causa in ('granizo', 'helada', 'lluvia', 'plaga', 'otro')),
  porcentaje_perdida numeric,
  transcripcion text,
  resumen text,
  registrado_por text
);

create index if not exists eventos_fecha_idx on public.eventos (fecha desc, created_at desc);
create index if not exists eventos_tipo_idx on public.eventos (tipo);

-- RLS activado y SIN políticas: solo el servidor (secret / service_role key) puede leer y escribir.
alter table public.parcelas enable row level security;
alter table public.bodegas enable row level security;
alter table public.eventos enable row level security;

-- ---------------------------------------------------------------------
-- Seed (solo si no hay parcelas). 28 kg por caja.
-- ---------------------------------------------------------------------
do $$
declare
  p_norte uuid; p_sur uuid; p_este uuid;
  b_valle uuid; b_andes uuid;
begin
  if exists (select 1 from public.parcelas) then
    return;
  end if;

  insert into public.parcelas (nombre, hectareas, cajas_estimadas) values ('Norte', 2.5, 500) returning id into p_norte;
  insert into public.parcelas (nombre, hectareas, cajas_estimadas) values ('Sur', 2.4, 480) returning id into p_sur;
  insert into public.parcelas (nombre, hectareas, cajas_estimadas) values ('Este', 2.2, 450) returning id into p_este;

  insert into public.bodegas (nombre, fecha_entrega_acordada, cajas_comprometidas)
    values ('Bodega El Valle', current_date + 5, 800) returning id into b_valle;
  insert into public.bodegas (nombre, fecha_entrega_acordada, cajas_comprometidas)
    values ('Bodega Los Andes', current_date + 12, 500) returning id into b_andes;

  insert into public.eventos (fecha, tipo, parcela_id, bodega_id, cajas, kilos, causa, porcentaje_perdida, transcripcion, resumen, registrado_por) values
    (current_date - 20, 'cosecha', p_norte, null, 110, 3080, null, null,
      'Hoy empezamos la vendimia en la parcela norte, sacamos 110 cajas de uva morada grande.',
      'Cosecha de 110 cajas en parcela Norte', 'Campesino'),
    (current_date - 18, 'cosecha', p_norte, null, 95, 2660, null, null,
      'Seguimos en la norte, hoy fueron 95 cajas.',
      'Cosecha de 95 cajas en parcela Norte', 'Campesino'),
    (current_date - 16, 'cosecha', p_este, null, 80, 2240, null, null,
      'Arrancamos con la parcela este, 80 cajas, la uva está bien dulce.',
      'Cosecha de 80 cajas en parcela Este', 'Campesino'),
    (current_date - 14, 'perdida', p_sur, null, 240, 6720, 'granizo', 50,
      'Anoche cayó una granizada fuerte, se perdió como la mitad de la parcela sur, los racimos quedaron reventados.',
      'Granizo: pérdida del 50% de la parcela Sur', 'Campesino'),
    (current_date - 13, 'nota', p_sur, null, null, null, null, null,
      'Pasamos por la sur a limpiar lo que dejó el granizo, hay que cosechar rápido lo que quedó sano.',
      'Limpieza de la parcela Sur tras el granizo', 'Campesino'),
    (current_date - 11, 'cosecha', p_sur, null, 70, 1960, null, null,
      'Sacamos 70 cajas de lo que se salvó en la parcela sur.',
      'Cosecha de 70 cajas en parcela Sur', 'Campesino'),
    (current_date - 10, 'entrega', null, b_valle, 150, 4200, null, null,
      'Llevamos 150 cajas a la Bodega El Valle, las recibieron sin problema.',
      'Entrega de 150 cajas a Bodega El Valle', 'Campesino'),
    (current_date - 7, 'cosecha', p_este, null, 120, 3360, null, null,
      'En la parcela este cosechamos 120 cajas.',
      'Cosecha de 120 cajas en parcela Este', 'Campesino'),
    (current_date - 5, 'cosecha', p_norte, null, 100, 2800, null, null,
      'Hoy cien cajas en la norte.',
      'Cosecha de 100 cajas en parcela Norte', 'Campesino'),
    (current_date - 3, 'entrega', null, b_andes, 120, 3360, null, null,
      'Entregamos 120 cajas a la Bodega Los Andes.',
      'Entrega de 120 cajas a Bodega Los Andes', 'Campesino'),
    (current_date - 2, 'perdida', p_este, null, 20, 560, 'lluvia', null,
      'Con la lluvia de ayer se pudrieron unas 20 cajas en la parcela este.',
      'Lluvia: 20 cajas perdidas en parcela Este', 'Campesino');
end $$;
