-- Óptica Falcón — Método de pago de los pedidos

-- Nunca se guarda el número completo de la tarjeta ni el CVV: solo la marca y los 4 últimos dígitos
alter table public.pedidos
    add column if not exists metodo_pago varchar(10) not null default 'EFECTIVO'
        check (metodo_pago in ('CREDITO', 'DEBITO', 'YAPE', 'EFECTIVO')),
    add column if not exists pago_detalle varchar(40)
        check (pago_detalle is null or pago_detalle !~ '[0-9]{5,}'),
    add column if not exists estado_pago varchar(10) not null default 'PENDIENTE'
        check (estado_pago in ('PENDIENTE', 'PAGADO')),
    drop constraint if exists pedidos_pago_coherente,
    add constraint pedidos_pago_coherente
        check (metodo_pago <> 'EFECTIVO' or estado_pago = 'PENDIENTE');

grant insert (metodo_pago, pago_detalle, estado_pago) on public.pedidos to anon, authenticated;

-- Consulta de un pedido por su código, ahora con el pago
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
               'metodo_pago', p.metodo_pago,
               'pago_detalle', p.pago_detalle,
               'estado_pago', p.estado_pago,
               'creado_en', p.creado_en,
               'actualizado_en', p.actualizado_en)
    from public.pedidos p
    where p.codigo_seguimiento = upper(trim(p_codigo));
$$;

revoke all on function public.consultar_pedido(text) from public;
grant execute on function public.consultar_pedido(text) to anon, authenticated;
