package com.opticafalcon.api;

import com.opticafalcon.api.config.Configuracion;
import com.opticafalcon.api.metricas.Metricas;
import com.opticafalcon.api.resiliencia.CacheConRespaldo;
import com.opticafalcon.api.resiliencia.CircuitBreaker;
import com.opticafalcon.api.supabase.SupabaseClient;
import java.time.Instant;

/**
 * Componentes compartidos por toda la réplica (uno por JVM). Se crean al primer uso.
 * La aplicación no guarda estado de usuario: cualquier réplica puede atender cualquier
 * petición, lo que permite escalar horizontalmente detrás del balanceador.
 */
public final class Contexto {

    private static volatile Contexto instancia;

    private final Configuracion config;
    private final Metricas metricas;
    private final SupabaseClient supabase;
    private final CacheConRespaldo<String> cacheCatalogo;
    private final Instant inicio = Instant.now();

    private Contexto(Configuracion config) {
        this.config = config;
        this.metricas = new Metricas();
        CircuitBreaker circuito = new CircuitBreaker("supabase", config.umbralFallosCircuito(), config.esperaCircuitoAbierto());
        this.supabase = new SupabaseClient(config, circuito, metricas);
        this.metricas.vincularCircuito(() -> circuito);
        this.cacheCatalogo = new CacheConRespaldo<>(config.cacheTtl());
    }

    public static Contexto get() {
        Contexto actual = instancia;
        if (actual == null) {
            synchronized (Contexto.class) {
                actual = instancia;
                if (actual == null) {
                    actual = new Contexto(Configuracion.desdeEntorno());
                    instancia = actual;
                }
            }
        }
        return actual;
    }

    public Configuracion config() { return config; }
    public Metricas metricas() { return metricas; }
    public SupabaseClient supabase() { return supabase; }
    public CacheConRespaldo<String> cacheCatalogo() { return cacheCatalogo; }
    public Instant inicio() { return inicio; }
}
