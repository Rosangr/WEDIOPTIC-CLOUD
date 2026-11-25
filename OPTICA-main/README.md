# Óptica Falcón (`OPTICA-main`)

Plataforma web comercial y de atención al cliente para **Óptica Falcón** (catálogo óptico, carrito de compras, agenda de citas visuales, registro de reparaciones y chatbot orientativo), construida sobre **Java 11 / Jakarta EE 9.1 (WAR)**, frontend web HTML5/CSS3/JS y arquitectura de datos orientada a **Supabase** (PostgreSQL + Storage).

---

## Objetivo General del Proyecto

Diseñar, migrar, contenedorizar y desplegar una arquitectura en la nube altamente disponible, resiliente y escalable a partir del sistema web **Óptica Falcón**, aplicando las mejores prácticas de gestión de infraestructura cloud (separación de activos estáticos y estado, persistencia gestionada en Supabase, observabilidad centralizada, contenedorización y tolerancia a fallos).

---

## Documentación y Artefactos

* **Documentación de Arquitectura Cloud (Markdown):** [`docs/arquitectura-cloud.md`](docs/arquitectura-cloud.md)
* **Documento de Arquitectura Imprimible a PDF (HTML):** [`docs/arquitectura-cloud.html`](docs/arquitectura-cloud.html) *(abrir en navegador y usar `Ctrl + P` -> Guardar como PDF)*
* **Esquema Relacional Supabase (PostgreSQL):** [`docs/sql/optica_cloud_schema.sql`](docs/sql/optica_cloud_schema.sql)
* **Plantilla de Variables Supabase:** [`.env.example`](.env.example)
* **Configuración JPA para Supabase:** [`persistence.xml`](OPTICA.G2/mavenproject1/mavenproject1/src/main/resources/META-INF/persistence.xml)
* **Servicio REST de Catálogo (`/resources/productos`):** [`ProductoService.java`](OPTICA.G2/mavenproject1/mavenproject1/src/main/java/com/mycompany/mavenproject1/resources/ProductoService.java)

---

## Resumen Técnico

| Eje de Análisis | Especificación |
| :--- | :--- |
| **Sistema Base ("As-Is")** | Monolito Jakarta EE 9.1 (`com.mycompany:mavenproject1:1.0-SNAPSHOT`, `.war`) para GlassFish/Payara con frontend HTML/CSS/JS y ~4.9 MB de activos multimedia acoplados; originalmente sin BD activa y con logs locales (`logs/optica.log`). |
| **Dimensionamiento Cloud** | Capa App: 1 vCPU dedicado, 2 GB RAM (JVM Heap 512–1024 MB + Metaspace + SO), tráfico estimado de ~4.7–21 GB/mes y picos de 80 usuarios concurrentes. Capa BD Supabase: 1–2 GB RAM, pooler Supavisor, almacenamiento SSD escalable. |
| **Modelo de Despliegue** | **PaaS gestionado orientado a runtime/contenedores** integrado con **Supabase** (elimina administración de SO, desacopla estado/logs locales y simplifica operación). |
| **Almacenamiento Cloud** | **Supabase PostgreSQL** para núcleo transaccional (ACID e integridad referencial en catálogo, usuarios, citas, reparaciones y pedidos) + **Supabase Storage** (bucket `optica-media` + CDN) para imágenes del catálogo. |
