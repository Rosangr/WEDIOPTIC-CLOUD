package com.opticafalcon.api.resiliencia;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * Patrón Cache-Aside con "stale-if-error": guarda la última respuesta válida.
 * Mientras está fresca se sirve sin consultar a Supabase (menos latencia y carga);
 * si Supabase falla, se puede servir la copia obsoleta en lugar de un error.
 */
public final class CacheConRespaldo<T> {

    /** Valor almacenado junto con el instante en que se obtuvo. */
    public static final class Entrada<T> {
        private final T valor;
        private final Instant obtenidoEn;

        Entrada(T valor, Instant obtenidoEn) {
            this.valor = valor;
            this.obtenidoEn = obtenidoEn;
        }

        public T valor() { return valor; }
        public Instant obtenidoEn() { return obtenidoEn; }
    }

    private final Duration ttl;
    private final Clock reloj;
    private volatile Entrada<T> entrada;

    public CacheConRespaldo(Duration ttl, Clock reloj) {
        this.ttl = ttl;
        this.reloj = reloj;
    }

    public CacheConRespaldo(Duration ttl) {
        this(ttl, Clock.systemUTC());
    }

    /** Devuelve el valor solo si todavía está dentro del TTL. */
    public Optional<Entrada<T>> fresca() {
        Entrada<T> actual = entrada;
        if (actual == null || ttl.isZero()) {
            return Optional.empty();
        }
        boolean vigente = Duration.between(actual.obtenidoEn, reloj.instant()).compareTo(ttl) < 0;
        return vigente ? Optional.of(actual) : Optional.empty();
    }

    /** Devuelve el último valor conocido aunque esté vencido (para degradación controlada). */
    public Optional<Entrada<T>> ultimaConocida() {
        return Optional.ofNullable(entrada);
    }

    public void guardar(T valor) {
        entrada = new Entrada<>(valor, reloj.instant());
    }

    /** Marca el valor como vencido pero lo conserva como respaldo. */
    public void invalidarFrescura() {
        Entrada<T> actual = entrada;
        if (actual != null) {
            entrada = new Entrada<>(actual.valor, Instant.EPOCH);
        }
    }
}
