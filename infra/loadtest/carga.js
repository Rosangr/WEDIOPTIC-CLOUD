// Prueba de carga y elasticidad con k6.
//   docker compose --profile pruebas run --rm k6
// Mientras corre, observa en Grafana cómo se reparte la carga entre las réplicas,
// la latencia p95 y el uso de CPU (umbral de escalado: 70 %).
import http from "k6/http";
import { check, sleep } from "k6";

const BASE = __ENV.BASE_URL || "http://localhost:8080";

export const options = {
  stages: [
    { duration: "30s", target: 10 },   // calentamiento
    { duration: "1m", target: 50 },    // pico de campaña (~80 usuarios concurrentes estimados)
    { duration: "1m", target: 80 },
    { duration: "30s", target: 0 },    // bajada
  ],
  thresholds: {
    http_req_failed: ["rate<0.05"],            // menos del 5 % de errores
    http_req_duration: ["p(95)<1500"],         // p95 por debajo de 1.5 s
  },
};

export default function () {
  const catalogo = http.get(`${BASE}/api/productos`, { tags: { ruta: "productos" } });
  check(catalogo, {
    "catálogo 200": (r) => r.status === 200,
    "catálogo con productos": (r) => Array.isArray(r.json()) && r.json().length > 0,
  });

  const info = http.get(`${BASE}/api/info`, { tags: { ruta: "info" } });
  check(info, { "info 200": (r) => r.status === 200 });

  http.get(`${BASE}/index.html`, { tags: { ruta: "estatico" } });

  // Trabajo de CPU para que el escalado sea visible (solo si DEMO_CAOS_HABILITADO=true)
  if (Math.random() < 0.3) {
    http.get(`${BASE}/api/caos/cpu?ms=80`, { tags: { ruta: "cpu" } });
  }
  sleep(1);
}
