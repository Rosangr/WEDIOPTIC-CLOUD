# Óptica Falcón — Arquitectura y Especificación Cloud

---

## 1. Objetivo General del Proyecto

Diseñar, migrar, contenedorizar y desplegar una arquitectura en la nube altamente disponible, resiliente y escalable a partir del sistema web empresarial **Óptica Falcón** (`OPTICA-main`), desarrollado sobre Java / Jakarta EE 9.1 y frontend web HTML5/CSS3/JS, aplicando las mejores prácticas de gestión de infraestructura cloud (desacople de estado, persistencia gestionada en **Supabase**, almacenamiento de objetos desacoplado, observabilidad centralizada, automatización y tolerancia a fallos).

---

## 2. Descripción y Diagnóstico del Sistema Base

### 2.1 Resumen del Software y Objetivo del Negocio
* **Nombre del sistema:** Plataforma Web Comercial y de Atención al Cliente **Óptica Falcón**.
* **Identificador Maven:** `com.mycompany:mavenproject1:1.0-SNAPSHOT` (empaquetado `war`).
* **Objetivo del negocio:** Digitalizar la presencia comercial y la atención al cliente de una óptica, permitiendo explorar el catálogo de productos ópticos (monturas para hombre, mujer y niños, lentes de sol, lectura, descanso, lentes de contacto y accesorios), gestionar un carrito de compras, reservar citas para exámenes visuales, registrar solicitudes de reparación de gafas, consultar un chatbot orientativo y acceder a la información de contacto de la sucursal.

### 2.2 Inventario Técnico de Componentes Principales
El repositorio base (`OPTICA-main`) contiene una aplicación web Maven (`OPTICA.G2/mavenproject1/mavenproject1`) estructurada en las siguientes capas:

| Capa | Ubicación en el repositorio | Tecnología / Artefacto | Responsabilidad |
| :--- | :--- | :--- | :--- |
| **Presentación (Frontend)** | `src/main/webapp/*.html`, `catahombre/`, `catamujer/`, `catakids/`, `servicios/`, `barrainferior/` | HTML5, CSS3 embebido, JavaScript Vanilla | Páginas MPA: inicio con carrusel y chatbot (`Index.html`), catálogo general y carrito (`productos.html`), catálogos segmentados (`catahombre.html`, `CM.html`, `CK.html`), servicios (`servicios.html`, `cita.html`, `repara.html`), institucional (`acerca.html`, `contacto.html`), login (`login.html`) y páginas legales (`barrainferior/*`). |
| **Activos Multimedia** | `src/main/webapp/imgproductos/`, `carousel/`, `carretehombre/`, `marcas.jpg`, `mediopago.png` | PNG / JPEG (~4.9 MB) | Imágenes del catálogo de productos, banners de carrusel principal y promocionales. |
| **Aplicación / API REST** | `src/main/java/com/mycompany/mavenproject1/` | Java 11, Jakarta EE 9.1 (JAX-RS + CDI) | `JakartaRestConfiguration.java` expone el contexto REST en `/resources`. `JakartaEE91Resource.java` expone `GET /resources/jakartaee9`. `ProductoService.java` expone el servicio REST de catálogo bajo `/resources/productos`. |
| **Configuración de Contenedor EE** | `src/main/webapp/WEB-INF/` (`web.xml`, `glassfish-web.xml`, `beans.xml`) | Servlet 5.0, GlassFish Descriptor, CDI 3.0 | Timeout de sesión HTTP de 30 minutos (`web.xml`), delegación de classloader para GlassFish/Payara (`glassfish-web.xml`) y descubrimiento automático de beans CDI (`bean-discovery-mode="all"`). |
| **Persistencia y Logging** | `src/main/resources/META-INF/` (`persistence.xml`, `logback.xml`) | JPA 3.0, Driver PostgreSQL JDBC (`42.7.3`), SLF4J 2.0 + Logback 1.4.11 | `persistence.xml` configurado para PostgreSQL en **Supabase** (`my_persistence_unit`). `logback.xml` escribe trazas en `logs/optica.log` y consola, con logger dedicado para `ProductoService` en nivel `DEBUG`. |
| **Dependencias y Calidad** | `pom.xml` | Maven, PostgreSQL JDBC, Guava 32.1.2, JUnit 5.7, Mockito 5.2, OWASP Dependency-Check | Driver JDBC para Supabase PostgreSQL, utilidades, framework de pruebas unitarias y análisis de vulnerabilidades en dependencias. |

### 2.3 Arquitectura Inicial ("As-Is")
El sistema previo seguía una **arquitectura monolítica de 2 capas acopladas**, empaquetada en un único archivo `.war` pensado para ejecutarse sobre un servidor de aplicaciones tradicional (**GlassFish / Payara**):

```mermaid
flowchart TB
    U[Cliente / Navegador Web] -->|HTTP/HTTPS| GF[Servidor de Aplicaciones Monolítico: GlassFish / Payara]
    subgraph WAR [Artefacto Único: mavenproject1-1.0-SNAPSHOT.war]
        FE[Frontend Estático HTML/CSS/JS + 4.9 MB Imágenes]
        API[API JAX-RS: /resources/jakartaee9, /resources/productos]
        LOG[Logback FileAppender]
        JPA[persistence.xml - Sin DataSource conectado originalmente]
    end
    GF --> WAR
    LOG -->|Escritura local| DISK[(Disco Local: logs/optica.log)]
```

### 2.4 Diagnóstico Técnico del Sistema Previo
Al auditar el código fuente original del proyecto se identificaron seis brechas principales para operar en la nube:

1. **Ausencia de persistencia real:** Originalmente `META-INF/persistence.xml` estaba vacío sin motor JDBC ni entidades. La información de productos y carrito residía en JavaScript dentro de `productos.html`, y los formularios de `cita.html` y `repara.html` solo mostraban `alert()` en cliente sin guardar en base de datos. *(Preparado ahora con driver `org.postgresql.Driver`, `persistence.xml`, `.env.example` y esquema SQL para **Supabase**).*
2. **Servicio de catálogo inicialmente vacío:** `ProductoService.java` se encontraba en **0 bytes** aunque `logback.xml` declaraba un logger explícito para `ProductoService`. Se implementó el recurso REST `/resources/productos` y se definió el esquema DDL en `docs/sql/optica_cloud_schema.sql`.
3. **Acoplamiento de activos estáticos pesados en el `.war`:** Los ~4.9 MB de imágenes (`imgproductos/`, `carousel/`, `carretehombre/`) se empaquetan dentro del mismo `.war`, consumiendo hilos de la JVM del servidor Jakarta EE para servir contenido binario estático.
4. **Estado y logs ligados al disco local:** `logback.xml` escribe en `logs/optica.log` en el sistema de archivos local y `web.xml` mantiene sesiones HTTP en memoria (`session-timeout: 30`), lo que impide escalar horizontalmente sin pérdida de estado o registros.
5. **Inconsistencia tecnológica en autenticación y rutas:** `login.html` envía el formulario hacia `tu_script_de_autenticacion.php` (ajeno a Jakarta EE y reemplazable por **Supabase Auth** / API REST); varias vistas (`Index.html`, `productos.html`, `acerca.html`, `contacto.html`) apuntan a `Menuprincipal.html` (inexistente; el inicio real es `Index.html`); `servicios/cita.html` tiene IDs JS desalineados respecto a su formulario y `Index.html` tiene un error tipográfico en `mostrarSugerencias()` (`sugerenciasDiv` en lugar de `sug`).
6. **Falta de documentación técnica de arquitectura y capacidad:** El `README.md` original solo contenía dos líneas descriptivas, sin inventario ni dimensionamiento de infraestructura cloud.

---

## 3. Análisis de Requerimientos Cloud

Para dimensionar la infraestructura se define un perfil de carga realista para **Óptica Falcón** considerando operación diaria y picos promocionales.

### 3.1 Supuestos Operacionales y Métricas Base
* **Usuarios activos mensuales (MAU):** 3,000 clientes/mes (crecimiento proyectado de +15% trimestral).
* **Concurrencia:** 15–25 usuarios concurrentes en horario habitual; pico de **80 usuarios concurrentes** en campañas promocionales.
* **Tasa de peticiones (Throughput):** 5–10 RPS promedio en horario comercial; **35–45 RPS en pico**.
* **Peso medido del sistema actual:**
  * Código fuente y configuraciones: `< 1 MB` (más librerías `.jar` en WAR ~12–18 MB sin dependencias ofimáticas innecesarias).
  * Activos estáticos actuales (`imgproductos/`, `carousel/`, `carretehombre/`, banners): **~4.9 MB** (~32 archivos multimedia).
  * Carga promedio por sesión (primera visita): ~1.2 MB en vistas e imágenes; ~15 KB por respuesta JSON de API REST.

### 3.2 Especificación de Cómputo (vCPU)
* **Servidor de Aplicaciones (Jakarta EE 9.1 / Payara o GlassFish / Java 11–17):**
  * **Entorno base / producción inicial:** **1 vCPU dedicado** (o 2 vCPU burstable) para la instancia de aplicación.
  * **Justificación:** La JVM requiere capacidad inicial para compilación JIT en arranque, recolección de basura (G1GC) y el pool de hilos HTTP (25–50 hilos concurrentes para JAX-RS, serialización JSON y consultas JDBC hacia Supabase).
  * **Escalamiento horizontal previsto:** De 1 a 3 instancias ante uso sostenido de CPU > 70% en picos de 80 usuarios concurrentes.
* **Base de Datos Gestionada (Supabase PostgreSQL):** **2 vCPU compartidos / 1 vCPU dedicado equivalente** (plan Supabase Pro / instancia micro-small) suficiente para < 50 conexiones activas mediante **Supavisor (connection pooler)** y consultas indexadas sobre catálogo, citas, reparaciones y pedidos.

### 3.3 Especificación de Memoria RAM
Desglose por componente para operar sin `OutOfMemoryError` ni degradación por recolección de basura:

| Componente en Memoria | Consumo Estimado | Justificación Técnica |
| :--- | :--- | :--- |
| **Sistema Operativo base (Linux minimal)** | ~180 – 250 MB | Kernel, procesos base y agente de plataforma. |
| **JVM Heap (`-Xms512m -Xmx1024m`)** | 512 – 1,024 MB | Caché de catálogo, DTOs JAX-RS, payloads JSON y pool de conexiones JDBC hacia Supabase. |
| **JVM Metaspace + Code Cache + Thread Stacks** | 250 – 350 MB | Clases de Jakarta EE 9.1, Driver PostgreSQL, Guava, Logback, SLF4J y stacks de ~40 hilos (~1 MB/hilo máximo). |
| **Margen de seguridad (Headroom 20%)** | ~250 MB | Absorción de picos de asignación durante ráfagas HTTP. |
| **Total RAM Requerida (Capa Aplicación)** | **2 GB RAM** (mínimo operativo: 1.5 GB) | Garantiza estabilidad del contenedor/instancia Java EE en producción. |
| **Total RAM Requerida (Capa BD Supabase)** | **1 – 2 GB RAM** | Shared buffers + caché de índices PostgreSQL + pooler Supavisor. |

### 3.4 Especificación de Almacenamiento
Segregación del almacenamiento según la naturaleza del dato en **Supabase**:

| Tipo de Dato | Volumen Inicial (Mes 1) | Proyección Año 1 | Servicio / Almacenamiento Recomendado |
| :--- | :--- | :--- | :--- |
| **Datos transaccionales** (productos, categorías, usuarios, citas, reparaciones, pedidos) | ~50 MB | ~1.5 – 3 GB (incluyendo índices y WAL) | **Supabase PostgreSQL (SSD gestionado)** — cobertura sobrada en plan base/Pro (8 GB+ SSD escalable). |
| **Activos multimedia del catálogo** (`imgproductos/`, carruseles, banners) | ~5 MB (actual: 4.9 MB) | ~5 – 15 GB (expansión de catálogo en alta resolución) | **Supabase Storage** (bucket `optica-media` sobre Object Storage S3 + CDN). |
| **Logs de aplicación** (`optica.log` + logs HTTP) | ~300 MB/mes | ~4 GB/año (retención rotativa de 30–90 días) | **Servicio centralizado de Logs / STDOUT** (sin disco local persistente). |
| **Respaldos automatizados (Backups)** | ~100 MB/snapshot | ~10 – 20 GB (backups diarios gestionados) | **Backups automáticos de Supabase**. |

### 3.5 Especificación de Tráfico de Red y Ancho de Banda
* **Tráfico de páginas + API REST:**
  * ~3,000 visitas/mes × 6 páginas promedio × 80 KB (HTML/CSS/JS/JSON con Gzip) = **~1.44 GB/mes**.
* **Tráfico multimedia (catálogo y carrusel vía Supabase Storage CDN):**
  * ~3,000 visitas/mes × 1.1 MB promedio de imágenes por sesión = **~3.30 GB/mes** en tráfico normal; en meses de campaña (12,000 visitas) alcanza **~15–20 GB/mes**.
* **Ancho de banda pico requerido:**
  * Escenario pico (80 usuarios concurrentes cargando catálogo en ventana de 10 s):
    `80 usuarios × 1.1 MB / 10 s = 8.8 MB/s ≈ 70.4 Mbps` (al entregar las imágenes desde el CDN de Supabase Storage, el tráfico que llega al servidor Jakarta EE cae > 80%, requiriendo `< 15 Mbps` en origen).
* **Latencia objetivo:** `< 150 ms` para endpoints REST (`/resources/productos`), `< 1.5 s` para carga completa de página en región Sudamérica / US-East más cercana al público objetivo (Perú, precios en `S/`).

---

## 4. Estrategia de Virtualización y Almacenamiento

### 4.1 Selección y Justificación del Modelo de Despliegue (IaaS vs. PaaS vs. Híbrido)

| Criterio Técnico | IaaS (VMs tradicionales) | PaaS + BaaS/DBaaS (PaaS Java + Supabase) | Modelo Híbrido (On-Premise + Cloud) |
| :--- | :--- | :--- | :--- |
| **Control del SO y Runtime** | Total (requiere administrar Linux, parches, JDK, GlassFish, PostgreSQL y firewall). | Alto sobre el runtime/contenedor de la app; el proveedor y Supabase gestionan SO, parches, TLS y motor PostgreSQL. | Complejo: exige VPN e interconexión entre infraestructura local y nube. |
| **Esfuerzo operativo** | Alto (mantenimiento manual de servidor de aplicaciones, BD y rotación de `logs/optica.log`). | **Bajo** (despliegue directo del artefacto `.war`/imagen, logs por stdout, BD y Storage gestionados en Supabase). | Muy alto para una óptica sin datacenter propio. |
| **Escalabilidad y Elasticidad** | Lenta (minutos para aprovisionar nuevas VMs). | **Rápida** (autoescalado horizontal en segundos + pooling de conexiones en Supavisor). | Limitada en el tramo on-premise. |
| **Costo para Óptica Falcón** | Pago 24/7 por VMs fijas de app y BD aunque no haya tráfico nocturno. | **Eficiente** (nivel de entrada económico/gratuito en Supabase para arranque y escalable bajo demanda). | Injustificado (sobrecoste de enlace y hardware local). |
| **Portabilidad a contenedores** | Requiere instalar Docker/K8s desde cero sobre VMs. | **Directa** (PaaS orientado a contenedores como Cloud Run / App Service / Render / Railway conectado a Supabase). | Complejidad innecesaria para el caso de uso. |

* **Decisión de Despliegue:** Se selecciona un **Modelo PaaS gestionado para la capa de aplicación Jakarta EE integrado con Supabase (DBaaS + Storage + Auth gestionado)**.
* **Justificación técnica:**
  1. **Eliminación de carga operativa:** El runtime Java/Jakarta EE corre en PaaS sin administrar parches de SO ni certificados TLS manualmente, mientras **Supabase** administra PostgreSQL, backups, connection pooling (Supavisor) y Object Storage.
  2. **Arquitectura *stateless*:** Corrige el acoplamiento detectado en `logback.xml` (`logs/optica.log` local) y sesiones en memoria, externalizando persistencia, usuarios e imágenes hacia Supabase y trazas hacia STDOUT.
  3. **Descarte de IaaS puro:** Instalar GlassFish y PostgreSQL manualmente sobre una VM IaaS reproduce los mismos riesgos de punto único de fallo (SPOF) del monolito actual y exige administración continua de seguridad y respaldos.
  4. **Descarte de Híbrido (On-Premise + Cloud):** Óptica Falcón no posee sistemas legacy físicos ni hardware acoplado por red local que justifiquen mantener servidores propios y túneles VPN.

### 4.2 Estrategia de Virtualización
* **Nivel de abstracción:** Virtualización basada en **hipervisor administrado por el proveedor cloud (KVM / Nitro / Hyper-V)** que ejecuta instancias Linux x86_64 aisladas, sobre las cuales corre el **runtime virtualizado de la JVM (Java 11/17) y aislamiento ligero mediante contenedores OCI**.
* **Beneficio:** Reduce el consumo base de memoria (~200 MB frente a > 600 MB de un sistema operativo completo adicional), acelera el arranque del servidor Jakarta EE y asegura paridad entre desarrollo y producción.

### 4.3 Selección y Justificación del Tipo de Almacenamiento Cloud

| Alternativa Cloud | Naturaleza | Adecuación a Óptica Falcón | Decisión |
| :--- | :--- | :--- | :--- |
| **Supabase PostgreSQL (SQL gestionado)** | Base de Datos Relacional (PostgreSQL 15+ / ACID) | **Óptima para el núcleo transaccional:** garantiza integridad referencial estricta entre `categorias`, `productos`, `usuarios`, `citas_visuales`, `reparaciones` y `pedidos/pedido_detalle`, transacciones ACID para stock, compatibilidad nativa con JDBC/JPA (`org.postgresql.Driver` en `pom.xml` y `persistence.xml`) e integración opcional con Supabase Auth (`auth.users`). | **SELECCIONADO (Núcleo transaccional)** |
| **Supabase Storage (Object Storage + CDN)** | Almacenamiento de Objetos HTTP sobre S3 | **Óptima para multimedia del catálogo:** ideal para los ~4.9 MB iniciales de imágenes (`imgproductos/`, `carousel/`, `carretehombre/`) bajo el bucket `optica-media`. Libera al servidor Java EE de servir estáticos, incluye entrega vía CDN y evita guardar binarios en la base de datos. | **SELECCIONADO (Activos estáticos)** |
| **Cloud Spanner** | SQL distribuido globalmente (NewSQL) | Diseñado para escalas globales multi-región con miles de TPS. Para una óptica regional (~3,000 usuarios/mes), su costo base por nodo es desproporcionado frente a Supabase PostgreSQL. | **DESCARTADO** |
| **Cloud Datastore / Firestore (NoSQL)** | Base de Datos Documental NoSQL | No soporta joins nativos ni claves foráneas estrictas para pedidos, citas y stock; obligaría a duplicar validaciones en Java. *(Podría evaluarse en el futuro únicamente como almacenamiento secundario para sesiones o historial conversacional del chatbot).* | **DESCARTADO para el núcleo** |

* **Modelo relacional propuesto:** Disponible en [`docs/sql/optica_cloud_schema.sql`](./sql/optica_cloud_schema.sql), donde cada producto almacena únicamente su `imagen_object_key` (ruta del objeto en el bucket `optica-media` de Supabase Storage) evitando blobs binarios en la base de datos.

### 4.4 Arquitectura Conceptual Objetivo

```mermaid
flowchart LR
    C[Cliente Web / Móvil] -->|HTTPS Estáticos + CDN| SS[(Supabase Storage<br/>Bucket: optica-media)]
    C -->|HTTPS API REST / Dinámico| PAAS[PaaS Gestionado: Runtime Java 11/17 + Jakarta EE 9.1<br/>/resources/productos, citas, reparaciones, auth]
    PAAS -->|JDBC SSL :5432 / Pool| PG[(Supabase PostgreSQL<br/>Catálogo, Usuarios, Citas, Reparaciones, Pedidos)]
    PAAS -->|API / URLs Públicas| SS
    PAAS -->|STDOUT / JSON| LOGS[(Cloud Logging Centralizado)]
```
