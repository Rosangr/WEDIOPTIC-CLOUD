-- ============================================================================
-- Datos iniciales del catálogo (idempotente: se puede ejecutar varias veces).
-- Las imágenes se sirven desde el frontend (assets/img/productos). Para moverlas
-- a Supabase Storage, sube los archivos al bucket público 'optica-media' y
-- actualiza imagen_url con la URL pública del objeto.
-- El archivo frontend/assets/data/catalogo-respaldo.json es una copia de estos
-- datos usada solo cuando la base de datos no está disponible.
-- ============================================================================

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
    (1, 'Limpiador Multimax 350 ml', 'Solución limpiadora y humectante para lentes de contacto y gafas.', 'Accesorios', 'UNISEX', 40.00, 35, 'assets/img/productos/limpiador-multimax.jpg'),
    (2, 'Gafas de sol NewVision Sport', 'Montura envolvente con protección UV400, ideal para deporte y uso urbano.', 'Lentes de sol', 'HOMBRE', 120.00, 18, 'assets/img/productos/gafas-sol-deportivas.jpg'),
    (3, 'Lentes de contacto Air Optix HydraGlyde', 'Lentes mensuales para astigmatismo con hidratación prolongada.', 'Lentes de contacto', 'UNISEX', 90.00, 24, 'assets/img/productos/lentes-contacto-airoptix.jpg'),
    (4, 'Montura clásica redonda', 'Armazón ligero de acetato para lectura y uso diario.', 'Monturas', 'MUJER', 50.00, 15, 'assets/img/productos/montura-redonda.jpg'),
    (5, 'Gafas de sol Vintage Steampunk', 'Lentes redondos polarizados con protectores laterales.', 'Lentes de sol', 'UNISEX', 60.00, 20, 'assets/img/productos/gafas-sol-vintage.jpg'),
    (6, 'Montura metálica ejecutiva', 'Montura rectangular de metal ultraliviana con plaquetas ajustables.', 'Monturas', 'HOMBRE', 85.00, 12, 'assets/img/productos/montura-metalica.jpg'),
    (7, 'Lentes de descanso con filtro azul', 'Lunas con filtro de luz azul para pantallas y trabajo de oficina.', 'Lentes de descanso', 'MUJER', 45.00, 22, 'assets/img/productos/montura-redonda.jpg'),
    (8, 'Montura flexible Kids', 'Montura resistente y flexible pensada para niños en edad escolar.', 'Monturas', 'KIDS', 55.00, 16, 'assets/img/productos/montura-metalica.jpg')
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

-- Sincroniza la secuencia de identidad tras insertar ids explícitos.
select setval(pg_get_serial_sequence('public.productos', 'id'), (select max(id) from public.productos));
