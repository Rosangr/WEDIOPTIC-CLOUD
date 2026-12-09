-- — Datos iniciales del catálogo

insert into public.categorias (nombre) values
    ('Monturas'),
    ('Lentes de sol'),
    ('Lentes de contacto'),
    ('Lentes de descanso'),
    ('Accesorios')
on conflict (nombre) do nothing;

insert into public.productos (id, nombre, descripcion, categoria_id, segmento, precio_soles, stock, imagen_url)
overriding system value
select v.id, v.nombre, v.descripcion, c.id, v.segmento, v.precio_soles, v.stock, v.imagen_url
from (values
    (1, 'Limpiador Multimax 350 ml', 'Cuidado esencial para mantener tus lentes limpios, seguros y en buen estado.', 'Accesorios', 'UNISEX', 40.00, 35, ''),
    (2, 'Gafas de sol NewVision Sport', 'Gafas solares con protección UV400 y una silueta cómoda para actividades al aire libre.', 'Lentes de sol', 'HOMBRE', 120.00, 18, ''),
    (3, 'Lentes de contacto Air Optix HydraGlyde', 'Lentes de contacto cómodos y fáciles de adaptar a tu rutina visual.', 'Lentes de contacto', 'UNISEX', 90.00, 24, ''),
    (4, 'Montura clásica redonda', 'Montura elegante y ligera con diseño femenino, ideal para darle personalidad a tu mirada.', 'Monturas', 'MUJER', 50.00, 15, ''),
    (5, 'Gafas de sol Vintage Steampunk', 'Gafas solares con protección UV400 y un diseño moderno que combina con cada ocasión.', 'Lentes de sol', 'UNISEX', 60.00, 20, ''),
    (6, 'Montura metálica ejecutiva', 'Montura clásica de líneas limpias y ajuste cómodo, pensada para el uso diario y profesional.', 'Monturas', 'HOMBRE', 85.00, 12, ''),
    (7, 'Lentes de descanso con filtro azul', 'Montura cómoda y femenina con protección contra la luz azul de las pantallas.', 'Lentes de descanso', 'MUJER', 45.00, 22, ''),
    (8, 'Montura flexible Kids', 'Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.', 'Monturas', 'KIDS', 55.00, 16, '')
) as v(id, nombre, descripcion, categoria, segmento, precio_soles, stock, imagen_url)
join public.categorias c on c.nombre = v.categoria
on conflict (id) do update set
    nombre = excluded.nombre,
    descripcion = excluded.descripcion,
    categoria_id = excluded.categoria_id,
    segmento = excluded.segmento,
    precio_soles = excluded.precio_soles,
    stock = excluded.stock,
    imagen_url = excluded.imagen_url;

select setval(pg_get_serial_sequence('public.productos', 'id'), (select max(id) from public.productos));


