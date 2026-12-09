package com.opticafalcon.api.supabase;

import com.opticafalcon.api.config.Configuracion;
import com.opticafalcon.api.metricas.Metricas;
import com.opticafalcon.api.resiliencia.CircuitBreaker;
import com.opticafalcon.api.resiliencia.Reintentos;
import java.io.IOException;
import java.net.ConnectException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.function.Supplier;
import java.util.logging.Logger;
import java.util.regex.Pattern;

/**
 * Cliente de la API REST (PostgREST) de Supabase.
 * Usa HTTPS sobre el puerto 443, por lo que no necesita la contraseña de la base de datos
 * ni abrir el puerto 5432: la seguridad la aplican las políticas RLS del esquema.
 * Todas las llamadas pasan por Retry + Circuit Breaker y se registran en las métricas.
 */
public final class SupabaseClient {

    private static final Logger LOG = Logger.getLogger(SupabaseClient.class.getName());
    private static final Pattern JWT = Pattern.compile("[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}");
    private static final Pattern IDENTIFICADOR = Pattern.compile("[a-z_][a-z0-9_]{0,62}");

    private final Configuracion config;
    private final HttpClient http;
    private final CircuitBreaker circuito;
    private final Reintentos reintentos;
    private final Metricas metricas;
    private volatile boolean caosActivo;

    public SupabaseClient(Configuracion config, CircuitBreaker circuito, Metricas metricas) {
        this.config = config;
        this.circuito = circuito;
        this.metricas = metricas;
        this.reintentos = new Reintentos(config.reintentos(), 200);
        this.http = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(Math.min(config.timeoutHttp().toMillis(), 3000)))
                .version(HttpClient.Version.HTTP_1_1)
                .build();
    }

    /** GET a una tabla/vista: devuelve el cuerpo JSON tal como lo entrega PostgREST. */
    public String seleccionar(String recurso, String consulta) {
        URI uri = construirUri("/rest/v1/" + validarIdentificador(recurso), consulta);
        return protegido("GET " + recurso, true, () -> {
            HttpRequest request = base(uri).GET().header("Accept", "application/json").build();
            return enviar(request);
        });
    }

    /** INSERT sin devolver la fila (la clave publishable no tiene permiso de lectura sobre datos personales). */
    public void insertar(String tabla, String json) {
        insertar(tabla, json, null);
    }

    /**
     * INSERT en nombre del cliente con sesión iniciada: se reenvía su token (JWT de Supabase Auth)
     * para que la base de datos vincule la fila a su cuenta (usuario_id = auth.uid()).
     */
    public void insertar(String tabla, String json, String tokenUsuario) {
        URI uri = construirUri("/rest/v1/" + validarIdentificador(tabla), null);
        protegido("POST " + tabla, false, () -> {
            HttpRequest.Builder builder = base(uri);
            if (tokenUsuario != null && JWT.matcher(tokenUsuario).matches()) {
                builder.setHeader("Authorization", "Bearer " + tokenUsuario);
            }
            HttpRequest request = builder
                    .header("Content-Type", "application/json")
                    .header("Prefer", "return=minimal")
                    .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                    .build();
            return enviar(request);
        });
    }

    /** Llama a una función RPC de PostgreSQL expuesta por PostgREST. */
    public String rpc(String funcion) {
        return rpc(funcion, "{}");
    }

    /** Llama a una función RPC con argumentos JSON (ej. {"p_codigo":"OF-..."}). */
    public String rpc(String funcion, String argumentosJson) {
        URI uri = construirUri("/rest/v1/rpc/" + validarIdentificador(funcion), null);
        return protegido("RPC " + funcion, true, () -> {
            HttpRequest request = base(uri)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(argumentosJson, StandardCharsets.UTF_8))
                    .build();
            return enviar(request);
        });
    }

    public CircuitBreaker circuito() {
        return circuito;
    }

    /** Solo para la demostración de tolerancia a fallos: simula que Supabase no responde. */
    public void activarCaos(boolean activo) {
        this.caosActivo = activo;
        LOG.warning(() -> "Simulación de caída de Supabase: " + (activo ? "ACTIVADA" : "desactivada"));
    }

    public boolean caosActivo() {
        return caosActivo;
    }

    private String protegido(String descripcion, boolean idempotente, Supplier<String> llamada) {
        long inicio = System.nanoTime();
        try {
            String resultado = circuito.ejecutar(
                    () -> reintentos.ejecutar(descripcion, llamada,
                            e -> e instanceof SupabaseException && debeReintentar((SupabaseException) e, idempotente)),
                    e -> !(e instanceof SupabaseException) || ((SupabaseException) e).esFalloDeDependencia());
            metricas.registrarLlamadaSupabase("ok", segundosDesde(inicio));
            return resultado;
        } catch (CircuitBreaker.CircuitoAbiertoException e) {
            metricas.registrarLlamadaSupabase("rechazada_circuito", segundosDesde(inicio));
            throw e;
        } catch (RuntimeException e) {
            metricas.registrarLlamadaSupabase("error", segundosDesde(inicio));
            LOG.warning(() -> "Fallo en " + descripcion + ": " + e.getMessage());
            throw e;
        }
    }

    /**
     * Las lecturas se reintentan ante cualquier fallo transitorio. Las escrituras solo si es
     * seguro que no se procesaron (sin conexión o 503 del gateway), para no duplicar registros.
     */
    private static boolean debeReintentar(SupabaseException e, boolean idempotente) {
        if (idempotente) {
            return e.esTransitorio();
        }
        return e.getCause() instanceof ConnectException || e.status() == 503 || e.status() == 429;
    }

    private String enviar(HttpRequest request) {
        if (caosActivo) {
            throw new SupabaseException("Fallo simulado de Supabase (modo demostración)", 0, new ConnectException("caos"));
        }
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            int status = response.statusCode();
            if (status >= 200 && status < 300) {
                return response.body();
            }
            throw new SupabaseException("Supabase respondió " + status + ": " + recortar(response.body()), status);
        } catch (HttpTimeoutException e) {
            throw new SupabaseException("Tiempo de espera agotado con Supabase", 0, e);
        } catch (IOException e) {
            throw new SupabaseException("Sin conexión con Supabase: " + e.getMessage(), 0, e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new SupabaseException("Petición a Supabase interrumpida", 0, e);
        }
    }

    private HttpRequest.Builder base(URI uri) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(uri)
                .timeout(config.timeoutHttp())
                .header("apikey", config.supabaseKey())
                .header("X-Client-Info", "optica-falcon-api/" + config.instancia());
        // Las claves antiguas (JWT "eyJ...") también deben ir en Authorization.
        // Las nuevas (sb_publishable_ / sb_secret_) solo van en "apikey".
        if (config.supabaseKey().startsWith("eyJ")) {
            builder.header("Authorization", "Bearer " + config.supabaseKey());
        }
        return builder;
    }

    private URI construirUri(String ruta, String consulta) {
        String base = config.supabaseUrl().toString();
        return URI.create(base + ruta + (consulta == null || consulta.isEmpty() ? "" : "?" + consulta));
    }

    private static String validarIdentificador(String nombre) {
        if (!IDENTIFICADOR.matcher(nombre).matches()) {
            throw new IllegalArgumentException("Identificador no permitido: " + nombre);
        }
        return nombre;
    }

    private static String recortar(String texto) {
        if (texto == null) {
            return "";
        }
        return texto.length() > 300 ? texto.substring(0, 300) + "..." : texto;
    }

    private static double segundosDesde(long inicioNanos) {
        return (System.nanoTime() - inicioNanos) / 1_000_000_000.0;
    }
}
