-- Óptica Falcón — Catálogo ampliado: productos con fotos de Hombres, Mujeres y Niños

insert into public.categorias (nombre) values
    ('Monturas'),
    ('Lentes de sol'),
    ('Lentes de descanso'),
    ('Lentes de contacto'),
    ('Limpieza y cuidado'),
    ('Accesorios')
on conflict (nombre) do nothing;

-- Reemplaza el catálogo anterior (los pedidos guardan sus productos en jsonb, no se ven afectados)
delete from public.productos;

insert into public.productos (id, nombre, descripcion, categoria_id, segmento, precio_soles, stock, imagen_url)
overriding system value
select v.id, v.nombre, v.descripcion, c.id, v.segmento, v.precio_soles, v.stock, v.imagen_url
from (values
    (1, 'Montura Metálica Rectangular Negra', 'Montura metálica delgada y ligera, de líneas rectas para el uso diario.', 'Monturas', 'HOMBRE', 149.90, 18, 'assets/img/productos/hombres/hombre3.jpg'),
    (2, 'Montura de Titanio Rectangular Gris', 'Titanio ultraliviano e hipoalergénico con plaquetas ajustables.', 'Monturas', 'HOMBRE', 229.90, 10, 'assets/img/productos/hombres/hombre7.jpg'),
    (3, 'Montura al Aire Rectangular sin Aro', 'Lunas sin aro con varillas negras: discreta y elegante.', 'Monturas', 'HOMBRE', 199.90, 8, 'assets/img/productos/hombres/hombre16.jpg'),
    (4, 'Montura Semi al Aire Negra con Plateado', 'Ceja negra y aro inferior metálico plateado.', 'Monturas', 'HOMBRE', 169.90, 14, 'assets/img/productos/hombres/hombre4.jpg'),
    (5, 'Montura Browline Negra y Plateada con Estuche', 'Estilo browline clásico; incluye estuche de regalo.', 'Monturas', 'HOMBRE', 179.90, 12, 'assets/img/productos/hombres/hombre14.jpg'),
    (6, 'Montura Clubmaster Metálica Negra', 'Metal negro mate de estilo clubmaster, ligera y resistente.', 'Monturas', 'HOMBRE', 159.90, 15, 'assets/img/productos/hombres/hombre13.jpg'),
    (7, 'Montura Aviador Doble Puente Negra', 'Acetato negro brillante con doble puente de estilo aviador.', 'Monturas', 'HOMBRE', 169.90, 13, 'assets/img/productos/hombres/hombre15.jpg'),
    (8, 'Montura Hexagonal Doble Puente Negra y Dorada', 'Aro hexagonal negro con detalles dorados y doble puente.', 'Monturas', 'HOMBRE', 219.90, 9, 'assets/img/productos/hombres/hombre11.jpg'),
    (9, 'Montura Hexagonal Doble Puente (Negro, Gris o Rosa)', 'Disponible en tres colores; indica el color al confirmar tu pedido.', 'Monturas', 'HOMBRE', 209.90, 11, 'assets/img/productos/hombres/hombre12.jpg'),
    (10, 'Montura Metálica Geométrica Plateada', 'Aro geométrico plateado, liviano y moderno.', 'Monturas', 'HOMBRE', 159.90, 16, 'assets/img/productos/hombres/hombre8.jpg'),
    (11, 'Lentes de Contacto Mensuales Transparentes (6 u.)', 'Lentes blandos de uso mensual con alta hidratación.', 'Lentes de contacto', 'HOMBRE', 99.90, 30, 'assets/img/productos/hombres/hombre2.jpg'),
    (12, 'Lentes de Contacto de Color Azul (2 u.)', 'Tono azul natural, con o sin medida.', 'Lentes de contacto', 'HOMBRE', 89.90, 20, 'assets/img/productos/hombres/hombre6.jpg'),
    (13, 'Lentes de Contacto de Color Tonos Naturales (2 u.)', 'Tonos miel, avellana y gris; elige el tuyo al confirmar.', 'Lentes de contacto', 'HOMBRE', 89.90, 20, 'assets/img/productos/hombres/hombre10.jpg'),
    (14, 'Limpiador de Bolsillo 45 ml con Paño', 'Spray compacto para llevar y paño de microfibra.', 'Limpieza y cuidado', 'HOMBRE', 34.90, 35, 'assets/img/productos/hombres/hombre1.jpg'),
    (15, 'Limpiador de Lentes en Spray (Pack x2)', 'Dos frascos de spray limpiador para lunas y pantallas.', 'Limpieza y cuidado', 'HOMBRE', 39.90, 30, 'assets/img/productos/hombres/hombre9.jpg'),
    (16, 'Kit de Limpieza para Lentes 30 ml', 'Spray limpiador de 30 ml en caja de regalo.', 'Limpieza y cuidado', 'HOMBRE', 44.90, 25, 'assets/img/productos/hombres/hombre5.jpg'),
    (17, 'Montura Cuadrada Oversize Negra', 'Acetato negro brillante en formato grande, moderno y favorecedor.', 'Monturas', 'MUJER', 159.90, 15, 'assets/img/productos/mujeres/mujer16.jpg'),
    (18, 'Montura Metálica Geométrica Dorada y Negra', 'Aro geométrico fino en negro con varillas doradas.', 'Monturas', 'MUJER', 179.90, 12, 'assets/img/productos/mujeres/mujer15.jpg'),
    (19, 'Montura Cat-Eye Metálica Rosa (2 tonos)', 'Silueta cat-eye en metal rosa; disponible en rosa palo y nude.', 'Monturas', 'MUJER', 189.90, 10, 'assets/img/productos/mujeres/mujer13.jpg'),
    (20, 'Montura Metálica Oro Rosa con Varillas Crema', 'Aro oro rosa ultradelgado y varillas color crema.', 'Monturas', 'MUJER', 169.90, 14, 'assets/img/productos/mujeres/mujer12.jpg'),
    (21, 'Montura Cat-Eye Dorada y Nude', 'Metal dorado con detalles nude y varillas suaves.', 'Monturas', 'MUJER', 179.90, 11, 'assets/img/productos/mujeres/mujer10.jpg'),
    (22, 'Montura Cat-Eye Lila con Brillantes', 'Ceja lila con brillantes en las esquinas y aro dorado.', 'Monturas', 'MUJER', 199.90, 9, 'assets/img/productos/mujeres/mujer8.jpg'),
    (23, 'Montura Cat-Eye Negra y Plateada', 'Cat-eye metálica negra con aro plateado, elegante y ligera.', 'Monturas', 'MUJER', 179.90, 12, 'assets/img/productos/mujeres/mujer5.jpg'),
    (24, 'Montura Cat-Eye Negra y Dorada', 'Acetato negro con varillas doradas de estilo vintage.', 'Monturas', 'MUJER', 169.90, 13, 'assets/img/productos/mujeres/mujer4.jpg'),
    (25, 'Lentes de Contacto Blandos Transparentes (6 u.)', 'Hidrogel suave de uso mensual, cómodos todo el día.', 'Lentes de contacto', 'MUJER', 99.90, 28, 'assets/img/productos/mujeres/mujer14.jpg'),
    (26, 'Lentes de Contacto Mensuales Confort (6 u.)', 'Alta oxigenación para usuarias de lentes de contacto y gafas.', 'Lentes de contacto', 'MUJER', 109.90, 25, 'assets/img/productos/mujeres/mujer11.jpg'),
    (27, 'Lentes de Contacto de Color Azul Cielo (2 u.)', 'Tono azul cielo natural, con o sin medida.', 'Lentes de contacto', 'MUJER', 89.90, 20, 'assets/img/productos/mujeres/mujer6.jpg'),
    (28, 'Lentes de Contacto de Color Tonos Miel (2 u.)', 'Tonos miel, avellana y gris; elige el tuyo al confirmar.', 'Lentes de contacto', 'MUJER', 89.90, 20, 'assets/img/productos/mujeres/mujer2.jpg'),
    (29, 'Spray Limpiador Antiempañante (Pack x2)', 'Limpia, evita el empañado y la estática de las lunas.', 'Limpieza y cuidado', 'MUJER', 39.90, 30, 'assets/img/productos/mujeres/mujer9.jpg'),
    (30, 'Limpiador de Bolsillo con Paño Morado', 'Spray compacto antirreflejo con paño de microfibra.', 'Limpieza y cuidado', 'MUJER', 34.90, 35, 'assets/img/productos/mujeres/mujer7.jpg'),
    (31, 'Solución Limpiadora Profesional (Pack x3) con Paños', 'Tres frascos de solución limpiadora y paños de microfibra de colores.', 'Limpieza y cuidado', 'MUJER', 54.90, 20, 'assets/img/productos/mujeres/mujer3.jpg'),
    (32, 'Limpiador Spray para Lentes (Pack x2)', 'Spray limpiador transparente y azul para el cuidado diario.', 'Limpieza y cuidado', 'MUJER', 39.90, 30, 'assets/img/productos/mujeres/mujer1.jpg'),
    (33, 'Montura Kids Escolar (Amarilla, Negra o Turquesa)', 'Montura flexible con varillas antideslizantes; indica el color al confirmar tu pedido.', 'Monturas', 'KIDS', 99.90, 18, 'assets/img/productos/ninos/nino8.jpg'),
    (34, 'Montura Kids Flexible de Silicona (Rosa o Azul)', 'Silicona suave con plaquetas integradas, resistente a dobleces y caídas.', 'Monturas', 'KIDS', 109.90, 15, 'assets/img/productos/ninos/nino7.jpg'),
    (35, 'Montura Kids Ovalada Azul', 'Acetato azul translúcido con varillas celestes, ligera y cómoda.', 'Monturas', 'KIDS', 99.90, 14, 'assets/img/productos/ninos/nino6.jpg'),
    (36, 'Montura Bebé Flexible Rosa con Banda', 'Sin tornillos y con banda ajustable para los más pequeños.', 'Monturas', 'KIDS', 119.90, 10, 'assets/img/productos/ninos/nino4.jpg'),
    (37, 'Montura Kids Cuadrada Transparente (4 colores)', 'Disponible en negro, cristal, celeste y rosa; muy liviana.', 'Monturas', 'KIDS', 94.90, 20, 'assets/img/productos/ninos/nino2.jpg'),
    (38, 'Montura Kids Browline Translúcida (Celeste o Gris)', 'Estilo browline con aro inferior metálico y acetato translúcido.', 'Monturas', 'KIDS', 94.90, 16, 'assets/img/productos/ninos/nino9.jpg'),
    (39, 'Montura Carey con Spray Limpiador y Paño', 'Montura de carey que incluye spray limpiador y paño de microfibra.', 'Monturas', 'KIDS', 129.90, 12, 'assets/img/productos/ninos/nino1.jpg'),
    (40, 'Gafas de Sol Kids Redondas Rosa', 'Filtro UV400 y montura rosa mate de forma redonda.', 'Lentes de sol', 'KIDS', 79.90, 18, 'assets/img/productos/ninos/nino3.jpg'),
    (41, 'Gafas de Sol Kids Cuadradas Negro Mate', 'Filtro UV400 con lunas oscuras y montura negra mate.', 'Lentes de sol', 'KIDS', 84.90, 18, 'assets/img/productos/ninos/nino5.jpg'),
    (42, 'Lentes de Contacto Blandos para Adolescentes (6 u.)', 'Hidrogel suave y transparente; solo con receta del especialista.', 'Lentes de contacto', 'KIDS', 99.90, 20, 'assets/img/productos/ninos/nino10.jpg'),
    (43, 'Limpiador de Lentes Antiempañante (Pack x2)', 'Spray para lunas de plástico y vidrio: antiempañante y antiestático.', 'Limpieza y cuidado', 'KIDS', 39.90, 30, 'assets/img/productos/ninos/nino11.jpg'),
    (44, 'Kit Limpiador de Lentes 30 ml con Caja', 'Spray limpiador de 30 ml en caja, ideal para la mochila.', 'Limpieza y cuidado', 'KIDS', 44.90, 25, 'assets/img/productos/ninos/nino12.jpg')
) as v(id, nombre, descripcion, categoria, segmento, precio_soles, stock, imagen_url)
join public.categorias c on c.nombre = v.categoria;

select setval(pg_get_serial_sequence('public.productos', 'id'), (select max(id) from public.productos));
