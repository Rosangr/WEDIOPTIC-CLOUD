-- Óptica Falcón — Catálogo ampliado: 16 productos por sección (Hombres, Mujeres, Niños y Catálogo general)

insert into public.categorias (nombre) values
    ('Monturas'),
    ('Lentes de sol'),
    ('Lentes de descanso'),
    ('Lentes de contacto'),
    ('Limpieza y cuidado'),
    ('Accesorios')
on conflict (nombre) do nothing;

-- Reemplaza el catálogo anterior
delete from public.productos;

insert into public.productos (id, nombre, descripcion, categoria_id, segmento, precio_soles, stock, imagen_url)
overriding system value
select v.id, v.nombre, v.descripcion, c.id, v.segmento, v.precio_soles, v.stock, v.imagen_url
from (values
    (1, 'Montura Rectangular Ejecutiva Negra', 'Montura clásica de líneas limpias y ajuste cómodo, pensada para el uso diario y profesional.', 'Monturas', 'HOMBRE', 149.90, 18, ''),
    (2, 'Montura Cuadrada Urban Carey', 'Montura clásica de líneas limpias y ajuste cómodo, pensada para el uso diario y profesional.', 'Monturas', 'HOMBRE', 159.90, 14, ''),
    (3, 'Montura Aviador Óptico Plata', 'Montura clásica de líneas limpias y ajuste cómodo, pensada para el uso diario y profesional.', 'Monturas', 'HOMBRE', 189.90, 12, ''),
    (4, 'Montura Browline Clásica', 'Montura clásica de líneas limpias y ajuste cómodo, pensada para el uso diario y profesional.', 'Monturas', 'HOMBRE', 169.90, 10, ''),
    (5, 'Montura Wayfarer Azul Noche', 'Montura clásica de líneas limpias y ajuste cómodo, pensada para el uso diario y profesional.', 'Monturas', 'HOMBRE', 139.90, 16, ''),
    (6, 'Montura Hexagonal Titanio', 'Montura clásica de líneas limpias y ajuste cómodo, pensada para el uso diario y profesional.', 'Monturas', 'HOMBRE', 219.90, 8, ''),
    (7, 'Montura Redonda Metálica Dorada', 'Montura clásica de líneas limpias y ajuste cómodo, pensada para el uso diario y profesional.', 'Monturas', 'HOMBRE', 179.90, 11, ''),
    (8, 'Montura Deportiva TR90 Grafito', 'Montura clásica de líneas limpias y ajuste cómodo, pensada para el uso diario y profesional.', 'Monturas', 'HOMBRE', 129.90, 20, ''),
    (9, 'Gafas de Sol Aviador Polarizado', 'Protección solar con estilo urbano, lentes UV400 y diseño cómodo para uso exterior.', 'Lentes de sol', 'HOMBRE', 249.90, 9, ''),
    (10, 'Gafas de Sol Wayfarer Negro Mate', 'Protección solar con estilo urbano, lentes UV400 y diseño cómodo para uso exterior.', 'Lentes de sol', 'HOMBRE', 199.90, 15, ''),
    (11, 'Gafas de Sol Deportivas Espejadas', 'Protección solar con estilo urbano, lentes UV400 y diseño cómodo para uso exterior.', 'Lentes de sol', 'HOMBRE', 229.90, 10, ''),
    (12, 'Gafas de Sol Clubmaster Carey', 'Protección solar con estilo urbano, lentes UV400 y diseño cómodo para uso exterior.', 'Lentes de sol', 'HOMBRE', 219.90, 7, ''),
    (13, 'Lentes de Descanso Filtro Azul Hombre', 'Montura ligera para reducir la fatiga visual durante el trabajo frente a pantallas.', 'Lentes de descanso', 'HOMBRE', 119.90, 22, ''),
    (14, 'Lentes de Contacto Mensuales HD (6 u.)', 'Lentes de contacto cómodos y fáciles de adaptar a tu rutina visual.', 'Lentes de contacto', 'HOMBRE', 99.90, 30, ''),
    (15, 'Lentes de Contacto Tóricos para Astigmatismo (6 u.)', 'Lentes de contacto cómodos y fáciles de adaptar a tu rutina visual.', 'Lentes de contacto', 'HOMBRE', 139.90, 18, ''),
    (16, 'Spray Limpiador Antiempañante 60 ml', 'Producto práctico para cuidar tus lentes y mantener una visión clara todos los días.', 'Limpieza y cuidado', 'HOMBRE', 29.90, 40, ''),
    (17, 'Montura Cat-Eye Rosa Nude', 'Montura elegante y ligera con diseño femenino, ideal para darle personalidad a tu mirada.', 'Monturas', 'MUJER', 159.90, 15, ''),
    (18, 'Montura Cat-Eye Carey Miel', 'Montura elegante y ligera con diseño femenino, ideal para darle personalidad a tu mirada.', 'Monturas', 'MUJER', 169.90, 12, ''),
    (19, 'Montura Redonda Acetato Lila', 'Montura elegante y ligera con diseño femenino, ideal para darle personalidad a tu mirada.', 'Monturas', 'MUJER', 149.90, 14, ''),
    (20, 'Montura Oversize Cuadrada Burdeos', 'Montura elegante y ligera con diseño femenino, ideal para darle personalidad a tu mirada.', 'Monturas', 'MUJER', 179.90, 9, ''),
    (21, 'Montura Metálica Ovalada Oro Rosa', 'Montura elegante y ligera con diseño femenino, ideal para darle personalidad a tu mirada.', 'Monturas', 'MUJER', 189.90, 10, ''),
    (22, 'Montura Mariposa Transparente', 'Montura elegante y ligera con diseño femenino, ideal para darle personalidad a tu mirada.', 'Monturas', 'MUJER', 169.90, 11, ''),
    (23, 'Montura Geométrica Dorada', 'Montura elegante y ligera con diseño femenino, ideal para darle personalidad a tu mirada.', 'Monturas', 'MUJER', 199.90, 8, ''),
    (24, 'Montura Rectangular Bicolor Negro y Fucsia', 'Montura elegante y ligera con diseño femenino, ideal para darle personalidad a tu mirada.', 'Monturas', 'MUJER', 159.90, 13, ''),
    (25, 'Gafas de Sol Cat-Eye Negro Degradado', 'Gafas solares con protección UV400 y un diseño moderno que combina con cada ocasión.', 'Lentes de sol', 'MUJER', 229.90, 10, ''),
    (26, 'Gafas de Sol Oversize Mariposa Marrón', 'Gafas solares con protección UV400 y un diseño moderno que combina con cada ocasión.', 'Lentes de sol', 'MUJER', 239.90, 8, ''),
    (27, 'Gafas de Sol Redondas Lente Rosado', 'Gafas solares con protección UV400 y un diseño moderno que combina con cada ocasión.', 'Lentes de sol', 'MUJER', 199.90, 12, ''),
    (28, 'Gafas de Sol Cuadradas Espejadas Oro', 'Gafas solares con protección UV400 y un diseño moderno que combina con cada ocasión.', 'Lentes de sol', 'MUJER', 249.90, 7, ''),
    (29, 'Lentes de Descanso Filtro Azul Mujer', 'Montura cómoda y femenina con protección contra la luz azul de las pantallas.', 'Lentes de descanso', 'MUJER', 119.90, 20, ''),
    (30, 'Lentes de Contacto de Color Miel (2 u.)', 'Lentes de contacto de uso cómodo, seleccionables según la indicación de tu especialista.', 'Lentes de contacto', 'MUJER', 89.90, 25, ''),
    (31, 'Lentes de Contacto Diarios Confort (30 u.)', 'Lentes de contacto de uso cómodo, seleccionables según la indicación de tu especialista.', 'Lentes de contacto', 'MUJER', 119.90, 28, ''),
    (32, 'Solución Multipropósito 360 ml', 'Solución práctica para limpiar y conservar tus lentes de forma segura.', 'Limpieza y cuidado', 'MUJER', 39.90, 35, ''),
    (33, 'Montura Flexible Kids Azul Cielo', 'Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.', 'Monturas', 'KIDS', 99.90, 20, ''),
    (34, 'Montura Kids Rosada con Brillos', 'Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.', 'Monturas', 'KIDS', 99.90, 18, ''),
    (35, 'Montura Redonda Kids Verde Lima', 'Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.', 'Monturas', 'KIDS', 94.90, 16, ''),
    (36, 'Montura Rectangular Kids Rojo', 'Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.', 'Monturas', 'KIDS', 94.90, 15, ''),
    (37, 'Montura Kids Amarilla Sol', 'Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.', 'Monturas', 'KIDS', 94.90, 14, ''),
    (38, 'Montura Kids Morado Galaxia', 'Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.', 'Monturas', 'KIDS', 104.90, 12, ''),
    (39, 'Montura Bebé de Silicona con Banda (0-3 años)', 'Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.', 'Monturas', 'KIDS', 119.90, 10, ''),
    (40, 'Montura Kids Bicolor Naranja y Azul', 'Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.', 'Monturas', 'KIDS', 99.90, 13, ''),
    (41, 'Montura Kids Deportiva con Elástico', 'Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.', 'Monturas', 'KIDS', 129.90, 11, ''),
    (42, 'Montura Kids Transparente Celeste', 'Montura infantil ligera y resistente, diseñada para brindar comodidad y seguridad todo el día.', 'Monturas', 'KIDS', 99.90, 15, ''),
    (43, 'Gafas de Sol Kids Polarizadas Azul', 'Gafas infantiles con protección UV400, diseño divertido y ajuste seguro para jugar.', 'Lentes de sol', 'KIDS', 89.90, 18, ''),
    (44, 'Gafas de Sol Kids Corazón Rosa', 'Gafas infantiles con protección UV400, diseño divertido y ajuste seguro para jugar.', 'Lentes de sol', 'KIDS', 79.90, 20, ''),
    (45, 'Gafas de Sol Kids Deportivas Naranja', 'Gafas infantiles con protección UV400, diseño divertido y ajuste seguro para jugar.', 'Lentes de sol', 'KIDS', 99.90, 12, ''),
    (46, 'Limpiador de Lentes Kids sin Alcohol 60 ml', 'Producto pensado para el cuidado visual infantil, fácil de usar y seguro.', 'Limpieza y cuidado', 'KIDS', 24.90, 30, ''),
    (47, 'Estuche Infantil Rígido Verde', 'Accesorio infantil práctico para proteger los lentes y facilitar su uso diario.', 'Accesorios', 'KIDS', 34.90, 25, ''),
    (48, 'Cordón Ajustable Kids', 'Accesorio infantil práctico para proteger los lentes y facilitar su uso diario.', 'Accesorios', 'KIDS', 19.90, 40, ''),
    (49, 'Limpiador de Lentes en Spray 120 ml', 'Cuidado esencial para mantener tus lentes limpios, seguros y en buen estado.', 'Limpieza y cuidado', 'UNISEX', 34.90, 50, ''),
    (50, 'Toallitas Limpiadoras Monodosis (52 u.)', 'Cuidado esencial para mantener tus lentes limpios, seguros y en buen estado.', 'Limpieza y cuidado', 'UNISEX', 29.90, 45, ''),
    (51, 'Paño de Microfibra Premium', 'Cuidado esencial para mantener tus lentes limpios, seguros y en buen estado.', 'Limpieza y cuidado', 'UNISEX', 12.90, 80, ''),
    (52, 'Kit de Limpieza Completo', 'Cuidado esencial para mantener tus lentes limpios, seguros y en buen estado.', 'Limpieza y cuidado', 'UNISEX', 44.90, 30, ''),
    (53, 'Solución Salina para Lentes de Contacto 500 ml', 'Cuidado esencial para mantener tus lentes limpios, seguros y en buen estado.', 'Limpieza y cuidado', 'UNISEX', 32.90, 35, ''),
    (54, 'Gotas Lubricantes Oculares 10 ml', 'Cuidado esencial para mantener tus lentes limpios, seguros y en buen estado.', 'Limpieza y cuidado', 'UNISEX', 27.90, 40, ''),
    (55, 'Lentes de Contacto Diarios (30 u.)', 'Lentes de contacto de uso diario o periódico, seleccionables según tu receta.', 'Lentes de contacto', 'UNISEX', 109.90, 30, ''),
    (56, 'Lentes de Contacto Quincenales (6 u.)', 'Lentes de contacto de uso diario o periódico, seleccionables según tu receta.', 'Lentes de contacto', 'UNISEX', 84.90, 26, ''),
    (57, 'Lentes de Contacto de Color Gris (2 u.)', 'Lentes de contacto de uso diario o periódico, seleccionables según tu receta.', 'Lentes de contacto', 'UNISEX', 89.90, 20, ''),
    (58, 'Estuche para Lentes de Contacto', 'Accesorio útil para proteger, limpiar o transportar tus lentes con facilidad.', 'Accesorios', 'UNISEX', 9.90, 60, ''),
    (59, 'Montura Unisex Redonda Negra', 'Montura versátil y cómoda, con diseño actual para acompañarte en cualquier ocasión.', 'Monturas', 'UNISEX', 139.90, 16, ''),
    (60, 'Montura Unisex Rectangular Transparente', 'Montura versátil y cómoda, con diseño actual para acompañarte en cualquier ocasión.', 'Monturas', 'UNISEX', 139.90, 14, ''),
    (61, 'Montura Unisex Metálica Plateada', 'Montura versátil y cómoda, con diseño actual para acompañarte en cualquier ocasión.', 'Monturas', 'UNISEX', 159.90, 12, ''),
    (62, 'Estuche Rígido Clásico', 'Accesorio útil para proteger, limpiar o transportar tus lentes con facilidad.', 'Accesorios', 'UNISEX', 29.90, 40, ''),
    (63, 'Cordón Sujetador Metálico', 'Accesorio útil para proteger, limpiar o transportar tus lentes con facilidad.', 'Accesorios', 'UNISEX', 24.90, 30, ''),
    (64, 'Kit de Reparación con Destornillador', 'Accesorio útil para proteger, limpiar o transportar tus lentes con facilidad.', 'Accesorios', 'UNISEX', 14.90, 50, '')
) as v(id, nombre, descripcion, categoria, segmento, precio_soles, stock, imagen_url)
join public.categorias c on c.nombre = v.categoria;

select setval(pg_get_serial_sequence('public.productos', 'id'), (select max(id) from public.productos));








