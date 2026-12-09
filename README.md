# Óptica Falcón

Tienda web de **Óptica Falcón**, una óptica ubicada en Villa Alejandro, Lima. Permite a los clientes ver el catálogo de lentes, armar un carrito, solicitar pedidos, reservar exámenes de vista, pedir la reparación de sus gafas y crear su cuenta.

El sistema corre en contenedores, con varias copias de la API detrás de un balanceador de carga, una base de datos en la nube (Supabase) y herramientas de monitoreo. Así sigue funcionando aunque falle una parte.

---

## Funcionalidades

- **Catálogo** de monturas, lentes de sol, lentes de contacto y accesorios, con filtros por línea (Hombres, Mujeres, Niños), búsqueda y categoría.
- **Carrito de compras** que se guarda en el navegador y permite enviar el pedido a la óptica.
- **Reserva de examen de vista** con fecha y turno.
- **Solicitud de reparación** de gafas.
- **Cuenta de usuario**: registro e inicio de sesión.
- **Suscripción** a promociones y cupones.
- **Asistente virtual** (chat) con respuestas sobre horarios, precios, citas, pagos y ubicación.
- Páginas de **servicios, contacto con mapa, nosotros, cupones** y documentos legales.
- Diseño **adaptable a celular**, con el mismo estilo en todas las páginas.

---

## Tecnologías

| Parte | Tecnología |
| :--- | :--- |
| Sitio web | HTML5, CSS3 y JavaScript |
| Servidor web y balanceador | Nginx |
| API | Java 17, Jakarta EE 9.1, Payara Micro |
| Base de datos y autenticación | Supabase (PostgreSQL + Auth) |
| Contenedores | Docker y Docker Compose |
| Orquestación | Kubernetes |
| Monitoreo | Prometheus, Grafana, Loki, Alloy y cAdvisor |
| Pruebas de carga | k6 |

---

## Contenido del repositorio

```text
WEDIOPTIC-CLOUD/
├── frontend/               Sitio web de la tienda
│   ├── *.html              Páginas: inicio, catálogo, examen de vista, reparación,
│   │                       pedido, servicios, contacto, nosotros, cuenta, cupones y legales
│   └── assets/
│       ├── css/            Hoja de estilos del sitio
│       ├── js/             Menú, carrito, chat, catálogo, formularios y cuenta
│       ├── img/            Imágenes de productos, banners y marcas
│       └── data/           Catálogo de respaldo
├── backend/                API en Java
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/java/com/opticafalcon/api/
│       ├── recursos/       Endpoints: productos, citas, reparaciones, pedidos, salud
│       ├── resiliencia/    Circuit breaker, reintentos y caché
│       ├── supabase/       Conexión con Supabase
│       ├── metricas/       Métricas para Prometheus
│       └── validacion/     Validación de los datos recibidos
├── supabase/migrations/    Tablas, seguridad y productos iniciales
├── infra/
│   ├── nginx/              Configuración del servidor web y balanceador
│   ├── monitoring/         Prometheus, alertas, Grafana y logs
│   ├── k8s/                Despliegue en Kubernetes
│   └── loadtest/           Prueba de carga
├── scripts/                Demostración de tolerancia a fallos
└── docker-compose.yml      Levanta todos los servicios
```

---

## Base de datos

| Tabla | Contenido |
| :--- | :--- |
| `categorias` | Categorías del catálogo |
| `productos` | Productos con precio, stock, imagen y línea (hombre, mujer, niños o unisex) |
| `citas_visuales` | Reservas de examen de vista |
| `reparaciones` | Solicitudes de reparación |
| `pedidos` | Pedidos enviados desde el carrito |
| `suscriptores` | Correos suscritos a promociones |

Los visitantes solo pueden ver el catálogo y enviar solicitudes. Nadie puede leer los datos personales de otros clientes.

---

## Ejecución

**Con Docker** (todos los servicios):

```bash
docker compose up -d --build
```

| Dirección | Servicio |
| :--- | :--- |
| http://localhost:8080 | Tienda |
| http://localhost:3000 | Grafana (monitoreo) |
| http://localhost:9090 | Prometheus (métricas y alertas) |
