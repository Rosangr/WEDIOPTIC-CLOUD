-- ============================================================================
-- Esquema Relacional para Supabase (PostgreSQL 15+)
-- Proyecto: Óptica Falcón (OPTICA-main)
-- Propósito: Sustentar la persistencia transaccional en Supabase PostgreSQL
--            (ACID + Integridad Referencial) y desacoplar los activos
--            multimedia hacia el bucket "optica-media" en Supabase Storage.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.categorias (
    id_categoria    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre          VARCHAR(80)  NOT NULL UNIQUE,
    segmento        VARCHAR(30)  NOT NULL CHECK (segmento IN ('HOMBRE', 'MUJER', 'KIDS', 'GENERAL')),
    descripcion     VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS public.productos (
    id_producto       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_categoria      BIGINT        NOT NULL REFERENCES public.categorias(id_categoria),
    nombre            VARCHAR(120)  NOT NULL,
    descripcion       TEXT,
    precio_soles      NUMERIC(10,2) NOT NULL CHECK (precio_soles >= 0),
    stock             INT           NOT NULL DEFAULT 0 CHECK (stock >= 0),
    imagen_object_key VARCHAR(255)  NOT NULL, -- Ruta en Supabase Storage bucket "optica-media" (ej. imgproductos/sol.jpeg)
    activo            BOOLEAN       NOT NULL DEFAULT TRUE,
    creado_en         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.usuarios (
    id_usuario      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    auth_user_id    UUID         UNIQUE, -- Referencia opcional a auth.users(id) de Supabase Auth
    nombre_completo VARCHAR(120) NOT NULL,
    correo          VARCHAR(150) NOT NULL UNIQUE,
    telefono        VARCHAR(25),
    rol             VARCHAR(20)  NOT NULL DEFAULT 'CLIENTE' CHECK (rol IN ('CLIENTE', 'ADMIN', 'OPTOMETRISTA')),
    creado_en       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.citas_visuales (
    id_cita           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario        BIGINT       REFERENCES public.usuarios(id_usuario),
    nombre_paciente   VARCHAR(120) NOT NULL,
    genero            VARCHAR(20)  CHECK (genero IN ('masculino', 'femenino', 'otro')),
    turno_preferencia VARCHAR(40)  NOT NULL, -- Mañana, Tarde, Noche (de servicios/cita.html)
    idioma_preferido  VARCHAR(40)  DEFAULT 'Español',
    fecha_solicitada  DATE         NOT NULL,
    estado            VARCHAR(20)  NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'CONFIRMADA', 'ATENDIDA', 'CANCELADA')),
    creado_en         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reparaciones (
    id_reparacion     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario        BIGINT       REFERENCES public.usuarios(id_usuario),
    nombre_cliente    VARCHAR(120) NOT NULL,
    telefono          VARCHAR(25)  NOT NULL,
    correo            VARCHAR(150) NOT NULL,
    producto_reparar  VARCHAR(120) NOT NULL,
    descripcion_falla TEXT         NOT NULL,
    fecha_preferencia DATE         NOT NULL,
    estado            VARCHAR(20)  NOT NULL DEFAULT 'RECIBIDA' CHECK (estado IN ('RECIBIDA', 'EN_TALLER', 'LISTA', 'ENTREGADA')),
    creado_en         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pedidos (
    id_pedido     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario    BIGINT        NOT NULL REFERENCES public.usuarios(id_usuario),
    total_soles   NUMERIC(10,2) NOT NULL CHECK (total_soles >= 0),
    estado        VARCHAR(20)   NOT NULL DEFAULT 'CREADO' CHECK (estado IN ('CREADO', 'PAGADO', 'DESPACHADO', 'CANCELADO')),
    creado_en     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pedido_detalle (
    id_detalle      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_pedido       BIGINT        NOT NULL REFERENCES public.pedidos(id_pedido) ON DELETE CASCADE,
    id_producto     BIGINT        NOT NULL REFERENCES public.productos(id_producto),
    cantidad        INT           NOT NULL CHECK (cantidad > 0),
    precio_unitario NUMERIC(10,2) NOT NULL CHECK (precio_unitario >= 0)
);

CREATE INDEX IF NOT EXISTS idx_productos_categoria ON public.productos(id_categoria);
CREATE INDEX IF NOT EXISTS idx_citas_fecha ON public.citas_visuales(fecha_solicitada, estado);
CREATE INDEX IF NOT EXISTS idx_reparaciones_estado ON public.reparaciones(estado);
CREATE INDEX IF NOT EXISTS idx_pedidos_usuario ON public.pedidos(id_usuario);

-- Datos semilla iniciales basados en src/main/webapp/productos.html
INSERT INTO public.categorias (nombre, segmento, descripcion) VALUES
    ('Accesorios', 'GENERAL', 'Limpiadores y cuidado de lentes'),
    ('Lentes de sol', 'GENERAL', 'Gafas con protección UV'),
    ('Lentes de contacto', 'GENERAL', 'Lentes de contacto estéticos y graduados'),
    ('Lentes de lectura', 'GENERAL', 'Monturas para lectura diaria'),
    ('Lentes de descanso', 'GENERAL', 'Monturas con filtro de luz azul')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.productos (id_categoria, nombre, descripcion, precio_soles, stock, imagen_object_key) VALUES
    (1, 'Limpiador NewEyes', 'Nuevo limpiador de gafas NewEyes de 350 ml', 40.00, 35, 'imgproductos/multimax.jpeg'),
    (2, 'Gafas sol-NewVision', 'Lo nuevo de la colección NewVision verano-2024', 120.00, 18, 'imgproductos/sol.jpeg'),
    (3, 'Lente de contacto estético', 'Lente de contacto color marrón', 90.00, 24, 'imgproductos/airoptix.jpg'),
    (4, 'Producto 1 - Lentes de lectura', 'Montura clásica para lectura diaria', 50.00, 15, 'imgproductos/imagen1.png'),
    (2, 'Producto 2 - Lentes de sol', 'Protección UV400 para uso urbano', 60.00, 20, 'imgproductos/imagen2.jpeg'),
    (4, 'Producto 3 - Lentes de lectura', 'Armazón ligero ergonómico', 85.00, 12, 'imgproductos/imagen3.jpeg'),
    (5, 'Producto 4 - Lentes de descanso', 'Filtro de luz azul para pantallas', 45.00, 22, 'imgproductos/imagen4.png');
