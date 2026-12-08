package com.opticafalcon.api.resiliencia;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.function.Supplier;
import java.util.logging.Logger;

/**
 * Patrón Circuit Breaker: tras N fallos consecutivos de Supabase deja de llamarlo
 * durante un tiempo (estado ABIERTO) y responde de inmediato con el plan de respaldo.
 * Pasado el tiempo deja pasar una petición de prueba (SEMI_ABIERTO): si funciona,
 * vuelve a CERRADO; si falla, se abre de nuevo. Evita fallos en cascada y
 * saturar un servicio que ya está caído.
 */
public final class CircuitBreaker {

    public enum Estado { CERRADO, SEMI_ABIERTO, ABIERTO }

    /** Error que indica que la llamada no se hizo porque el circuito está abierto. */
    public static final class CircuitoAbiertoException extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public CircuitoAbiertoException(String nombre) {
            super("Circuito '" + nombre + "' abierto: se omite la llamada al servicio externo");
        }
    }

    private static final Logger LOG = Logger.getLogger(CircuitBreaker.class.getName());

    private final String nombre;
    private final int umbralFallos;
    private final Duration espera;
    private final Clock reloj;

    private Estado estado = Estado.CERRADO;
    private int fallosConsecutivos;
    private Instant abiertoDesde;
    private boolean pruebaEnCurso;

    public CircuitBreaker(String nombre, int umbralFallos, Duration espera, Clock reloj) {
        this.nombre = nombre;
        this.umbralFallos = umbralFallos;
        this.espera = espera;
        this.reloj = reloj;
    }

    public CircuitBreaker(String nombre, int umbralFallos, Duration espera) {
        this(nombre, umbralFallos, espera, Clock.systemUTC());
    }

    /**
     * Ejecuta la operación protegida. Las excepciones para las que {@code esFalloDeDependencia}
     * devuelve false (por ejemplo, errores de validación 4xx) no cuentan como fallo.
     */
    public <T> T ejecutar(Supplier<T> operacion, java.util.function.Predicate<RuntimeException> esFalloDeDependencia) {
        antesDeLlamar();
        try {
            T resultado = operacion.get();
            registrarExito();
            return resultado;
        } catch (RuntimeException e) {
            if (esFalloDeDependencia.test(e)) {
                registrarFallo();
            } else {
                registrarExito();
            }
            throw e;
        }
    }

    private synchronized void antesDeLlamar() {
        if (estado == Estado.ABIERTO) {
            if (Duration.between(abiertoDesde, reloj.instant()).compareTo(espera) >= 0) {
                cambiarEstado(Estado.SEMI_ABIERTO);
            } else {
                throw new CircuitoAbiertoException(nombre);
            }
        }
        if (estado == Estado.SEMI_ABIERTO) {
            if (pruebaEnCurso) {
                throw new CircuitoAbiertoException(nombre);
            }
            pruebaEnCurso = true;
        }
    }

    private synchronized void registrarExito() {
        fallosConsecutivos = 0;
        pruebaEnCurso = false;
        if (estado != Estado.CERRADO) {
            cambiarEstado(Estado.CERRADO);
        }
    }

    private synchronized void registrarFallo() {
        pruebaEnCurso = false;
        fallosConsecutivos++;
        if (estado == Estado.SEMI_ABIERTO || fallosConsecutivos >= umbralFallos) {
            abiertoDesde = reloj.instant();
            if (estado != Estado.ABIERTO) {
                cambiarEstado(Estado.ABIERTO);
            }
        }
    }

    private void cambiarEstado(Estado nuevo) {
        LOG.warning(() -> "Circuit breaker '" + nombre + "': " + estado + " -> " + nuevo
                + " (fallos consecutivos: " + fallosConsecutivos + ")");
        estado = nuevo;
    }

    /** Estado actual, considerando si ya venció la espera del estado ABIERTO. */
    public synchronized Estado estado() {
        if (estado == Estado.ABIERTO
                && Duration.between(abiertoDesde, reloj.instant()).compareTo(espera) >= 0) {
            return Estado.SEMI_ABIERTO;
        }
        return estado;
    }

    public synchronized int fallosConsecutivos() {
        return fallosConsecutivos;
    }

    public String nombre() {
        return nombre;
    }
}
