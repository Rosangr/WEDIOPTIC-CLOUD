package com.opticafalcon.api.metricas;

import com.opticafalcon.api.resiliencia.CircuitBreaker;
import java.lang.management.ManagementFactory;
import java.lang.management.MemoryUsage;
import java.lang.management.OperatingSystemMXBean;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.DoubleAdder;
import java.util.concurrent.atomic.LongAdder;
import java.util.function.Supplier;

/**
 * Métricas de la aplicación en formato de texto de Prometheus (sin dependencias externas).
 * Prometheus las recoge de /api/metrics en cada réplica y Grafana las grafica.
 */
public final class Metricas {

    private static final double[] BUCKETS = {0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5};

    /** Histograma acumulativo simple, compatible con histogram_quantile(). */
    private static final class Histograma {
        private final LongAdder[] cubetas = new LongAdder[BUCKETS.length];
        private final LongAdder cuenta = new LongAdder();
        private final DoubleAdder suma = new DoubleAdder();

        Histograma() {
            for (int i = 0; i < cubetas.length; i++) {
                cubetas[i] = new LongAdder();
            }
        }

        void observar(double segundos) {
            for (int i = 0; i < BUCKETS.length; i++) {
                if (segundos <= BUCKETS[i]) {
                    cubetas[i].increment();
                }
            }
            cuenta.increment();
            suma.add(segundos);
        }
    }

    private final long inicioMs = System.currentTimeMillis();
    private final Map<String, LongAdder> peticiones = new ConcurrentHashMap<>();
    private final Map<String, Histograma> latencias = new ConcurrentHashMap<>();
    private final Map<String, LongAdder> llamadasSupabase = new ConcurrentHashMap<>();
    private final Histograma latenciaSupabase = new Histograma();
    private final Map<String, LongAdder> cache = new ConcurrentHashMap<>();
    private final Map<String, LongAdder> solicitudes = new ConcurrentHashMap<>();
    private final LongAdder enCurso = new LongAdder();
    private volatile Supplier<CircuitBreaker> circuito = () -> null;

    public void vincularCircuito(Supplier<CircuitBreaker> proveedor) {
        this.circuito = proveedor;
    }

    public void inicioPeticion() {
        enCurso.increment();
    }

    public void finPeticion(String metodo, String ruta, int status, double segundos) {
        enCurso.decrement();
        peticiones.computeIfAbsent(metodo + "|" + ruta + "|" + status, k -> new LongAdder()).increment();
        latencias.computeIfAbsent(metodo + "|" + ruta, k -> new Histograma()).observar(segundos);
    }

    public void registrarLlamadaSupabase(String resultado, double segundos) {
        llamadasSupabase.computeIfAbsent(resultado, k -> new LongAdder()).increment();
        if (!"rechazada_circuito".equals(resultado)) {
            latenciaSupabase.observar(segundos);
        }
    }

    public void registrarCache(String resultado) {
        cache.computeIfAbsent(resultado, k -> new LongAdder()).increment();
    }

    public void registrarSolicitud(String tipo) {
        solicitudes.computeIfAbsent(tipo, k -> new LongAdder()).increment();
    }

    public String exportar() {
        StringBuilder sb = new StringBuilder(4096);

        cabecera(sb, "optica_http_requests_total", "counter", "Peticiones HTTP atendidas por la API");
        new TreeMap<>(peticiones).forEach((clave, valor) -> {
            String[] p = clave.split("\\|");
            linea(sb, "optica_http_requests_total", etiquetas("method", p[0], "ruta", p[1], "status", p[2]), valor.sum());
        });

        cabecera(sb, "optica_http_request_duration_seconds", "histogram", "Latencia de las peticiones HTTP");
        new TreeMap<>(latencias).forEach((clave, h) -> {
            String[] p = clave.split("\\|");
            histograma(sb, "optica_http_request_duration_seconds", h, "method", p[0], "ruta", p[1]);
        });

        cabecera(sb, "optica_http_requests_en_curso", "gauge", "Peticiones HTTP en curso");
        linea(sb, "optica_http_requests_en_curso", "", enCurso.sum());

        cabecera(sb, "optica_supabase_llamadas_total", "counter", "Llamadas a Supabase por resultado");
        new TreeMap<>(llamadasSupabase).forEach((r, v) -> linea(sb, "optica_supabase_llamadas_total", etiquetas("resultado", r), v.sum()));

        cabecera(sb, "optica_supabase_duracion_seconds", "histogram", "Latencia de las llamadas a Supabase");
        histograma(sb, "optica_supabase_duracion_seconds", latenciaSupabase);

        cabecera(sb, "optica_cache_catalogo_total", "counter", "Uso de la caché del catálogo");
        new TreeMap<>(cache).forEach((r, v) -> linea(sb, "optica_cache_catalogo_total", etiquetas("resultado", r), v.sum()));

        cabecera(sb, "optica_solicitudes_registradas_total", "counter", "Solicitudes de clientes guardadas en Supabase");
        new TreeMap<>(solicitudes).forEach((t, v) -> linea(sb, "optica_solicitudes_registradas_total", etiquetas("tipo", t), v.sum()));

        CircuitBreaker cb = circuito.get();
        if (cb != null) {
            cabecera(sb, "optica_circuit_breaker_estado", "gauge", "Estado del circuit breaker de Supabase (0=cerrado, 1=semiabierto, 2=abierto)");
            linea(sb, "optica_circuit_breaker_estado", etiquetas("circuito", cb.nombre()), cb.estado().ordinal());
        }

        MemoryUsage heap = ManagementFactory.getMemoryMXBean().getHeapMemoryUsage();
        cabecera(sb, "optica_jvm_heap_bytes", "gauge", "Memoria heap de la JVM");
        linea(sb, "optica_jvm_heap_bytes", etiquetas("tipo", "usada"), heap.getUsed());
        linea(sb, "optica_jvm_heap_bytes", etiquetas("tipo", "comprometida"), heap.getCommitted());
        linea(sb, "optica_jvm_heap_bytes", etiquetas("tipo", "maxima"), heap.getMax());

        cabecera(sb, "optica_jvm_hilos", "gauge", "Hilos activos de la JVM");
        linea(sb, "optica_jvm_hilos", "", ManagementFactory.getThreadMXBean().getThreadCount());

        OperatingSystemMXBean os = ManagementFactory.getOperatingSystemMXBean();
        if (os instanceof com.sun.management.OperatingSystemMXBean) {
            double cpu = ((com.sun.management.OperatingSystemMXBean) os).getProcessCpuLoad();
            if (cpu >= 0) {
                cabecera(sb, "optica_proceso_cpu_uso", "gauge", "Uso de CPU del proceso (0 a 1, relativo a las CPU disponibles)");
                linea(sb, "optica_proceso_cpu_uso", "", cpu);
            }
        }

        cabecera(sb, "optica_uptime_seconds", "gauge", "Segundos desde que inició la réplica");
        linea(sb, "optica_uptime_seconds", "", (System.currentTimeMillis() - inicioMs) / 1000.0);
        return sb.toString();
    }

    private static void histograma(StringBuilder sb, String nombre, Histograma h, String... etiquetasBase) {
        for (int i = 0; i < BUCKETS.length; i++) {
            linea(sb, nombre + "_bucket", etiquetas(concat(etiquetasBase, "le", java.math.BigDecimal.valueOf(BUCKETS[i]).stripTrailingZeros().toPlainString())), h.cubetas[i].sum());
        }
        linea(sb, nombre + "_bucket", etiquetas(concat(etiquetasBase, "le", "+Inf")), h.cuenta.sum());
        linea(sb, nombre + "_sum", etiquetas(etiquetasBase), h.suma.sum());
        linea(sb, nombre + "_count", etiquetas(etiquetasBase), h.cuenta.sum());
    }

    private static String[] concat(String[] base, String k, String v) {
        String[] r = new String[base.length + 2];
        System.arraycopy(base, 0, r, 0, base.length);
        r[base.length] = k;
        r[base.length + 1] = v;
        return r;
    }

    private static void cabecera(StringBuilder sb, String nombre, String tipo, String ayuda) {
        sb.append("# HELP ").append(nombre).append(' ').append(ayuda).append('\n');
        sb.append("# TYPE ").append(nombre).append(' ').append(tipo).append('\n');
    }

    private static void linea(StringBuilder sb, String nombre, String etiquetas, double valor) {
        sb.append(nombre).append(etiquetas).append(' ').append(numero(valor)).append('\n');
    }

    private static String etiquetas(String... pares) {
        if (pares.length == 0) {
            return "";
        }
        StringBuilder sb = new StringBuilder("{");
        for (int i = 0; i < pares.length; i += 2) {
            if (i > 0) {
                sb.append(',');
            }
            sb.append(pares[i]).append("=\"")
                    .append(pares[i + 1].replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n"))
                    .append('"');
        }
        return sb.append('}').toString();
    }

    private static String numero(double v) {
        if (v == Math.rint(v) && !Double.isInfinite(v) && Math.abs(v) < 1e15) {
            return Long.toString((long) v);
        }
        return String.format(Locale.ROOT, "%.6f", v);
    }
}
