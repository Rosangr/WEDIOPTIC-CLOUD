-- Óptica Falcón — Panel del cliente: pedidos y citas de cada cuenta, y soporte técnico

-- Las solicitudes hechas con sesión iniciada quedan vinculadas a la cuenta
alter table public.pedidos
    add column if not exists usuario_id uuid default auth.uid() references auth.users (id) on delete set null;
alter table public.citas_visuales
    add column if not exists usuario_id uuid default auth.uid() references auth.users (id) on delete set null;
alter table public.reparaciones
    add column if not exists usuario_id uuid default auth.uid() references auth.users (id) on delete set null;

create index if not exists idx_pedidos_usuario on public.pedidos (usuario_id);
create index if not exists idx_citas_usuario on public.citas_visuales (usuario_id);
create index if not exists idx_reparaciones_usuario on public.reparaciones (usuario_id);

-- Cada cliente solo puede ver sus propias solicitudes
drop policy if exists "Pedidos: el cliente ve los suyos" on public.pedidos;
create policy "Pedidos: el cliente ve los suyos"
    on public.pedidos for select to authenticated using (usuario_id = (select auth.uid()));

drop policy if exists "Citas: el cliente ve las suyas" on public.citas_visuales;
create policy "Citas: el cliente ve las suyas"
    on public.citas_visuales for select to authenticated using (usuario_id = (select auth.uid()));

drop policy if exists "Reparaciones: el cliente ve las suyas" on public.reparaciones;
create policy "Reparaciones: el cliente ve las suyas"
    on public.reparaciones for select to authenticated using (usuario_id = (select auth.uid()));

grant select on public.pedidos, public.citas_visuales, public.reparaciones to authenticated;

-- Mensajes de soporte técnico
create table if not exists public.mensajes_soporte (
    id          bigint generated always as identity primary key,
    usuario_id  uuid         default auth.uid() references auth.users (id) on delete set null,
    nombre      varchar(120) not null check (char_length(trim(nombre)) >= 3),
    correo      varchar(150) not null check (correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    asunto      varchar(20)  not null check (asunto in ('PEDIDO', 'PAGO', 'CITA', 'REPARACION', 'CUENTA', 'WEB', 'OTRO')),
    codigo_pedido varchar(11) check (codigo_pedido is null or codigo_pedido ~ '^OF-[A-HJ-NP-Z2-9]{8}$'),
    mensaje     varchar(1500) not null check (char_length(trim(mensaje)) >= 10),
    estado      varchar(12)  not null default 'ABIERTO' check (estado in ('ABIERTO', 'EN_PROCESO', 'RESUELTO')),
    creado_en   timestamptz  not null default now()
);

alter table public.mensajes_soporte enable row level security;

drop policy if exists "Soporte: cualquier visitante puede escribir" on public.mensajes_soporte;
create policy "Soporte: cualquier visitante puede escribir"
    on public.mensajes_soporte for insert to anon, authenticated with check (estado = 'ABIERTO');

drop policy if exists "Soporte: el cliente ve sus mensajes" on public.mensajes_soporte;
create policy "Soporte: el cliente ve sus mensajes"
    on public.mensajes_soporte for select to authenticated using (usuario_id = (select auth.uid()));

revoke all on public.mensajes_soporte from anon, authenticated;
grant insert (nombre, correo, asunto, codigo_pedido, mensaje) on public.mensajes_soporte to anon, authenticated;
grant select on public.mensajes_soporte to authenticated;
