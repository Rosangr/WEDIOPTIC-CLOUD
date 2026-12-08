package com.opticafalcon.api.config;

import java.net.InetAddress;
import java.net.URI;
import java.time.Duration;
import java.util.Map;

/**
 * Configuración externalizada (12-Factor App): todo se lee de variables de entorno,
 * de modo que la misma imagen Docker sirve para desarrollo, Docker Compose y Kubernetes.
 */
public final class Configuracion {

    private final URI supabaseUrl;
    private final String supabaseKey;
    private final String instancia;
    private final Duration cacheTtl;
    private final Duration timeoutHttp;
    private final int reintentos;
    private final int umbralFallosCircuito;
    private final Duration esperaCircuitoAbierto;
    private final boolean caosHabilitado;

    Configuracion(Map<String, String> env) {
        String url = requerida(env, "SUPABASE_URL").replaceAll("/+$", "");
        if (!url.startsWith("https://") && !url.startsWith("http://")) {
            throw new IllegalStateException("SUPABASE_URL debe empezar con https://");
        }
        this.supabaseUrl = URI.create(url);
        this.supabaseKey = requerida(env, "SUPABASE_KEY");
        this.instancia = env.getOrDefault("INSTANCIA_ID", nombreHost());
        this.cacheTtl = Duration.ofSeconds(entero(env, "CACHE_TTL_SEGUNDOS", 60, 0, 3600));
        this.timeoutHttp = Duration.ofMillis(entero(env, "HTTP_TIMEOUT_MS", 4000, 500, 30000));
        this.reintentos = entero(env, "REINTENTOS", 2, 0, 5);
        this.umbralFallosCircuito = entero(env, "CB_UMBRAL_FALLOS", 3, 1, 50);
        this.esperaCircuitoAbierto = Duration.ofSeconds(entero(env, "CB_ESPERA_SEGUNDOS", 20, 1, 600));
        this.caosHabilitado = Boolean.parseBoolean(env.getOrDefault("DEMO_CAOS_HABILITADO", "false"));
    }

    public static Configuracion desdeEntorno() {
        return new Configuracion(System.getenv());
    }

    public static Configuracion desde(Map<String, String> env) {
        return new Configuracion(env);
    }

    private static String requerida(Map<String, String> env, String nombre) {
        String valor = env.get(nombre);
        if (valor == null || valor.isBlank()) {
            throw new IllegalStateException("Falta configurar la variable de entorno " + nombre);
        }
        return valor.trim();
    }

    private static int entero(Map<String, String> env, String nombre, int defecto, int min, int max) {
        String valor = env.get(nombre);
        if (valor == null || valor.isBlank()) {
            return defecto;
        }
        try {
            int n = Integer.parseInt(valor.trim());
            if (n < min || n > max) {
                throw new IllegalStateException(nombre + " debe estar entre " + min + " y " + max);
            }
            return n;
        } catch (NumberFormatException e) {
            throw new IllegalStateException(nombre + " debe ser un número entero", e);
        }
    }

    private static String nombreHost() {
        try {
            return InetAddress.getLocalHost().getHostName();
        } catch (Exception e) {
            return "desconocida";
        }
    }

    public URI supabaseUrl() { return supabaseUrl; }
    public String supabaseKey() { return supabaseKey; }
    public String instancia() { return instancia; }
    public Duration cacheTtl() { return cacheTtl; }
    public Duration timeoutHttp() { return timeoutHttp; }
    public int reintentos() { return reintentos; }
    public int umbralFallosCircuito() { return umbralFallosCircuito; }
    public Duration esperaCircuitoAbierto() { return esperaCircuitoAbierto; }
    public boolean caosHabilitado() { return caosHabilitado; }
}
