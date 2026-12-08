-- ============================================================================
-- Óptica Falcón — Esquema inicial en Supabase (PostgreSQL 15+)
--
-- Aplicar con la CLI:   supabase link --project-ref zggbjvshrtwizoffwhvo
--                       supabase db push
-- o pegar este archivo y luego 20261208000200_datos_iniciales.sql en el
-- SQL Editor del panel de Supabase.
--
-- ATENCIÓN: la sección 0 elimina las tablas de versiones anteriores del
-- proyecto (mismos nombres, columnas distintas) para evitar conflictos.
-- Solo contenían datos de ejemplo. Si ya tienes datos reales, respáldalos antes.
-- ============================================================================

-- 0. Limpieza de esquemas anteriores del proyecto ----------------------------
drop view  if exists public.catalogo_publico;
drop table if exists public.pedido_detalle cascade;
drop table if exists public.pedidos cascade;
drop table if exists public.reparaciones cascade;
drop table if exists public.citas_visuales cascade;
drop table if exists public.suscriptores cascade;
drop table if exists public.usuarios cascade;
drop table if exists public.productos cascade;
drop table if exists public.categorias cascade;

-- 1. Catálogo -----------------------------------------------------------------
create table public.categorias (
    id          smallint generated always as identity primary key,
    nombre      varchar(80) not null unique
);

create table public.productos (
    id            bigint generated always as identity primary key,
    nombre        varchar(120)  not null,
    descripcion   text,
    categoria_id  smallint      not null references public.categorias (id),
    segmento      varchar(10)   not null default 'UNISEX'
                  check (segmento in ('HOMBRE', 'MUJER', 'KIDS', 'UNISEX')),
    precio_soles  numeric(10,2) not null check (precio_soles >= 0),
    stock         integer       not null default 0 check (stock >= 0),
    -- Ruta relativa del frontend o URL pública de Supabase Storage (bucket optica-media)
    imagen_url    text          not null,
    activo        boolean       not null default true,
    creado_en     timestamptz   not null default now()
);

create index idx_productos_categoria on public.productos (categoria_id);
create index idx_productos_segmento on public.productos (segmento) where activo;

-- Vista de solo lectura que consume la API y el frontend (mismo formato JSON).
create view public.catalogo_publico
with (security_invoker = on) as
select p.id,
       p.nombre,
       p.descripcion,
       c.nombre as categoria,
       p.segmento,
       p.precio_soles,
       p.stock,
       p.imagen_url
from public.productos p
join public.categorias c on c.id = p.categoria_id
where p.activo;

-- 2. Solicitudes de clientes (solo escritura desde la web) --------------------
create table public.citas_visuales (
    id               bigint generated always as identity primary key,
    nombre_paciente  varchar(120) not null check (char_length(trim(nombre_paciente)) >= 3),
    correo           varchar(150) not null check (correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    telefono         varchar(20)  not null check (telefono ~ '^[0-9+ ()-]{6,20}$'),
    fecha_cita       date         not null check (fecha_cita >= current_date),
    turno            varchar(10)  not null check (turno in ('MANANA', 'TARDE', 'NOCHE')),
    idioma           varchar(2)   not null default 'ES' check (idioma in ('ES', 'EN', 'FR')),
    motivo           varchar(500),
    estado           varchar(12)  not null default 'PENDIENTE'
                     check (estado in ('PENDIENTE', 'CONFIRMADA', 'ATENDIDA', 'CANCELADA')),
    creado_en        timestamptz  not null default now()
);

create table public.reparaciones (
    id                bigint generated always as identity primary key,
    nombre_cliente    varchar(120)  not null check (char_length(trim(nombre_cliente)) >= 3),
    telefono          varchar(20)   not null check (telefono ~ '^[0-9+ ()-]{6,20}$'),
    correo            varchar(150)  not null check (correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    producto          varchar(120)  not null,
    descripcion_falla varchar(1000) not null check (char_length(trim(descripcion_falla)) >= 10),
    fecha_preferida   date          not null check (fecha_preferida >= current_date),
    estado            varchar(12)   not null default 'RECIBIDA'
                      check (estado in ('RECIBIDA', 'EN_TALLER', 'LISTA', 'ENTREGADA')),
    creado_en         timestamptz   not null default now()
);

create table public.pedidos (
    id              bigint generated always as identity primary key,
    nombre_cliente  varchar(120)  not null check (char_length(trim(nombre_cliente)) >= 3),
    telefono        varchar(20)   not null check (telefono ~ '^[0-9+ ()-]{6,20}$'),
    correo          varchar(150)  not null check (correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    -- [{ "id": "1", "nombre": "...", "cantidad": 2, "precio_soles": 40.00 }, ...]
    items           jsonb         not null check (
                        case when jsonb_typeof(items) = 'array'
                             then jsonb_array_length(items) between 1 and 50
                             else false end),
    total_soles     numeric(10,2) not null check (total_soles >= 0),
    notas           varchar(500),
    estado          varchar(12)   not null default 'CREADO'
                    check (estado in ('CREADO', 'CONFIRMADO', 'ENTREGADO', 'CANCELADO')),
    creado_en       timestamptz   not null default now()
);

create table public.suscriptores (
    id         bigint generated always as identity primary key,
    correo     varchar(150) not null unique check (correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    creado_en  timestamptz  not null default now()
);

create index idx_citas_fecha on public.citas_visuales (fecha_cita, estado);
create index idx_reparaciones_estado on public.reparaciones (estado);
create index idx_pedidos_estado on public.pedidos (estado, creado_en desc);

-- 3. Seguridad: Row Level Security --------------------------------------------
-- La clave publishable actúa con el rol "anon" (o "authenticated" con sesión).
-- Pueden LEER el catálogo activo y CREAR solicitudes, pero nunca leer,
-- modificar ni borrar datos personales de otros clientes.
alter table public.categorias     enable row level security;
alter table public.productos      enable row level security;
alter table public.citas_visuales enable row level security;
alter table public.reparaciones   enable row level security;
alter table public.pedidos        enable row level security;
alter table public.suscriptores   enable row level security;

create policy "Catálogo: lectura pública de categorías"
    on public.categorias for select to anon, authenticated using (true);

create policy "Catálogo: lectura pública de productos activos"
    on public.productos for select to anon, authenticated using (activo);

create policy "Citas: cualquier visitante puede solicitar"
    on public.citas_visuales for insert to anon, authenticated with check (estado = 'PENDIENTE');

create policy "Reparaciones: cualquier visitante puede solicitar"
    on public.reparaciones for insert to anon, authenticated with check (estado = 'RECIBIDA');

create policy "Pedidos: cualquier visitante puede solicitar"
    on public.pedidos for insert to anon, authenticated with check (estado = 'CREADO');

create policy "Suscriptores: cualquier visitante puede suscribirse"
    on public.suscriptores for insert to anon, authenticated with check (true);

-- Privilegios mínimos (principio de menor privilegio).
revoke all on public.categorias, public.productos, public.citas_visuales,
              public.reparaciones, public.pedidos, public.suscriptores,
              public.catalogo_publico
    from anon, authenticated;

grant select on public.categorias, public.productos, public.catalogo_publico to anon, authenticated;
grant insert (nombre_paciente, correo, telefono, fecha_cita, turno, idioma, motivo)
    on public.citas_visuales to anon, authenticated;
grant insert (nombre_cliente, telefono, correo, producto, descripcion_falla, fecha_preferida)
    on public.reparaciones to anon, authenticated;
grant insert (nombre_cliente, telefono, correo, items, total_soles, notas)
    on public.pedidos to anon, authenticated;
grant insert (correo) on public.suscriptores to anon, authenticated;

-- 4. Comprobación de salud usada por la API (readiness probe) -----------------
create or replace function public.estado_servicio()
returns json
language sql
stable
security invoker
set search_path = ''
as $$
    select json_build_object('ok', true, 'hora_bd', now(),
                             'productos_activos', (select count(*) from public.productos where activo));
$$;

revoke all on function public.estado_servicio() from public;
grant execute on function public.estado_servicio() to anon, authenticated;

comment on view public.catalogo_publico is 'Catálogo activo en el formato JSON que consumen la API Jakarta EE y el frontend.';
comment on function public.estado_servicio() is 'Verificación de conectividad para /api/health/ready.';
