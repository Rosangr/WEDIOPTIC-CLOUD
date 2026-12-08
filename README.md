# Óptica Falcón — Arquitectura Cloud (Proyecto Final · Servicios Cloud)

Tienda web de **Óptica Falcón** (catálogo, carrito, citas de examen visual, reparaciones, pedidos y cuentas de usuario) migrada a una arquitectura en la nube **contenedorizada, balanceada, monitoreada y tolerante a fallos**, con **Supabase** como base de datos gestionada.

| Pieza | Tecnología |
| :--- | :--- |
| Frontend | HTML5 + CSS + JavaScript (un solo diseño para todas las páginas) |
| Borde / balanceador | Nginx 1.28 (proxy inverso, `least_conn`, rate limit, failover y respaldo estático) |
| API | Java 17 · Jakarta EE 9.1 · Payara Micro 6 (2 réplicas sin estado) |
| Datos | Supabase: PostgreSQL 15 con RLS, Auth y Storage |
| Orquestación | Docker Compose (local) y Kubernetes (Deployments, Services, HPA, PDB, NetworkPolicy) |
| Monitoreo | Prometheus + Grafana + Loki + Alloy + cAdvisor, con alertas |

---

## Estructura del repositorio

```text
WEDIOPTIC-CLOUD/
├── frontend/                 Sitio web (lo sirve Nginx)
│   ├── *.html                Páginas: inicio, catálogo, cita, reparación, pedido, cuenta, legales...
│   └── assets/
│       ├── css/estilos.css   Hoja de estilos única (paleta esmeralda / coral)
│       ├── js/               layout (menú, pie, carrito, chat), api, catálogo, formularios, cuenta
│       ├── img/              Imágenes optimizadas y sin duplicados (~430 KB en total)
│       └── data/             Catálogo de respaldo (si la base de datos no responde)
├── backend/                  API REST Jakarta EE
│   ├── Dockerfile            Build multi-etapa (Maven -> Payara Micro, usuario no root)
│   ├── pom.xml
│   └── src/main/java/com/opticafalcon/api/
│       ├── recursos/         /api/productos, /api/citas, /api/reparaciones, /api/pedidos, /api/health...
│       ├── resiliencia/      CircuitBreaker, Reintentos (backoff), CacheConRespaldo
│       ├── supabase/         Cliente REST de Supabase
│       ├── metricas/         Métricas Prometheus + filtro de trazabilidad
│       └── validacion/       Validación de solicitudes (lista blanca)
├── supabase/migrations/      Esquema, políticas RLS y datos iniciales
├── infra/
│   ├── nginx/                Configuración del balanceador e imagen del frontend
│   ├── monitoring/           Prometheus, alertas, Alloy, Grafana (datasources + tablero)
│   ├── k8s/                  Manifiestos de Kubernetes
│   └── loadtest/             Prueba de carga k6
├── scripts/                  Demostración de tolerancia a fallos (PowerShell)
├── docker-compose.yml
└── .env.example
```

---

## 1. Preparar Supabase (una sola vez)

**Opción A — SQL Editor (más simple):** en el panel de Supabase abre *SQL Editor* y ejecuta, en este orden:

1. `supabase/migrations/20261208000100_esquema_inicial.sql`
2. `supabase/migrations/20261208000200_datos_iniciales.sql`

**Opción B — Supabase CLI:**

```bash
supabase login
supabase init              # crea supabase/config.toml (las migraciones ya están en la carpeta)
supabase link --project-ref zggbjvshrtwizoffwhvo
supabase db push           # pide la contraseña de la base de datos
```

> El primer archivo **borra y recrea** las tablas del proyecto (`productos`, `categorias`, `citas_visuales`, `reparaciones`, `pedidos`, `suscriptores`, `usuarios`, `pedido_detalle`) porque las versiones anteriores tenían otras columnas. Si ya guardaste datos reales, respáldalos antes.

La aplicación usa la **clave publishable** (`sb_publishable_...`), que es pública por diseño: las políticas **RLS** solo permiten leer el catálogo y crear solicitudes; nadie puede leer los datos personales de otros clientes. **No se necesita la contraseña de la base de datos** en la aplicación.

Para que el registro de usuarios funcione sin confirmar correo durante la demo, puedes desactivar *Authentication → Sign In / Providers → Email → Confirm email*.

---

## 2. Ejecutar todo con Docker

Requisito: Docker Desktop.

```bash
docker compose up -d --build
```

La primera vez tarda unos minutos (descarga imágenes y compila con Maven). Payara necesita ~40 s para arrancar.

| URL | Qué es |
| :--- | :--- |
| <http://localhost:8080> | Tienda (Nginx → 2 réplicas de la API) |
| <http://localhost:8080/api/info> | Réplica que atendió la petición |
| <http://localhost:8080/api/health/supabase> | Conexión real con Supabase |
| <http://localhost:3000> | Grafana · tablero *Óptica Falcón — Operación cloud* (admin / admin) |
| <http://localhost:9090/alerts> | Prometheus · reglas de alerta |

```bash
docker compose ps                    # estado y healthchecks
docker compose logs -f backend-1     # logs de una réplica
docker compose down                  # detener (agrega -v para borrar los volúmenes)
```

**Sin Docker:** el sitio también funciona abriendo `frontend/` con cualquier servidor estático (por ejemplo, la extensión Live Server de VS Code o GitHub Pages). Si no encuentra la API, el navegador consulta Supabase directamente y, si tampoco hay conexión, usa el catálogo de respaldo.

---

## 3. Demostración (semana 18)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\demo-failover.ps1
```

El script muestra: balanceo entre réplicas → caída de una réplica → caída de todas (catálogo de respaldo) → recuperación → caída simulada de Supabase (circuit breaker + caché) → recuperación automática. Mientras corre, mira Grafana.

Prueba de carga y elasticidad:

```bash
docker compose --profile pruebas run --rm k6
```

El guion completo de la exposición y el informe técnico se entregan aparte (documentación del proyecto).

---

## 4. Kubernetes (opcional)

```bash
# Con minikube
minikube start --cpus 4 --memory 6g
minikube addons enable ingress
minikube addons enable metrics-server
eval $(minikube docker-env)          # en PowerShell: & minikube -p minikube docker-env --shell powershell | Invoke-Expression
docker build -t optica-falcon-api:2.0.0 ./backend
docker build -t optica-falcon-web:2.0.0 -f infra/nginx/Dockerfile .
kubectl apply -f infra/k8s/
kubectl -n optica-falcon get pods,hpa
```

---

## 5. Cumplimiento de la rúbrica

| Criterio | Dónde está |
| :--- | :--- |
| 1. Análisis y arquitectura base | Informe técnico (entregado aparte) — Fase 1: diagnóstico, requerimientos de cómputo/RAM/almacenamiento/red, PaaS + DBaaS justificado |
| 2. Contenedorización y orquestación | `backend/Dockerfile` (multi-etapa, no root, healthcheck), `infra/nginx/Dockerfile`, `docker-compose.yml`, `infra/k8s/` |
| 3. Infraestructura, monitoreo y escalabilidad | 5 redes segmentadas (pública, privada, NAT, monitoreo, gestión), NetworkPolicies, Prometheus + Grafana + Loki, alertas, HPA 2→6, prueba k6 |
| 4. Resiliencia y patrones | Circuit Breaker, Retry con backoff, Cache-Aside, Fallback, Health Endpoint, balanceo con failover, réplicas sin estado, PDB, DRP (informe técnico, Fase 3) |
| 5. Sustentación | `scripts/demo-failover.ps1`, tablero de Grafana y guía de sustentación (entregada aparte) |
