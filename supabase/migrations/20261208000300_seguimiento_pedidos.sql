-- Óptica Falcón — Seguimiento de pedidos

-- Código de seguimiento único por pedido (ej. OF-7K2MPX9Q)
alter table public.pedidos
    add column if not exists codigo_seguimiento varchar(11) unique
        check (codigo_seguimiento ~ '^OF-[A-HJ-NP-Z2-9]{8}$'),
    add column if not exists actualizado_en timestamptz not null default now();

-- Fecha de la última actualización del estado
create or replace function public.marcar_actualizacion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.actualizado_en := now();
    return new;
end;
$$;

drop trigger if exists pedidos_actualizado_en on public.pedidos;
create trigger pedidos_actualizado_en
    before update on public.pedidos
    for each row execute function public.marcar_actualizacion();

-- Los pedidos nuevos desde la web deben traer su código
drop policy if exists "Pedidos: cualquier visitante puede solicitar" on public.pedidos;
create policy "Pedidos: cualquier visitante puede solicitar"
    on public.pedidos for insert to anon, authenticated
    with check (estado = 'CREADO' and codigo_seguimiento is not null);

grant insert (codigo_seguimiento) on public.pedidos to anon, authenticated;

-- Consulta de un pedido solo con su código (no expone teléfono ni correo)
create or replace function public.consultar_pedido(p_codigo text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
    select json_build_object(
               'codigo', p.codigo_seguimiento,
               'estado', p.estado,
               'nombre_cliente', p.nombre_cliente,
               'items', p.items,
               'total_soles', p.total_soles,
               'notas', p.notas,
               'creado_en', p.creado_en,
               'actualizado_en', p.actualizado_en)
    from public.pedidos p
    where p.codigo_seguimiento = upper(trim(p_codigo));
$$;

revoke all on function public.consultar_pedido(text) from public;
grant execute on function public.consultar_pedido(text) to anon, authenticated;
