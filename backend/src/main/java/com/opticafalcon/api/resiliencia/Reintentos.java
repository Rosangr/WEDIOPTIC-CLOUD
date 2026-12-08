package com.opticafalcon.api.resiliencia;

import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Predicate;
import java.util.function.Supplier;
import java.util.logging.Logger;

/**
 * Patrón Retry con backoff exponencial y jitter: reintenta fallos transitorios
 * (red, 502/503/504) esperando 200 ms, 400 ms, 800 ms... más un componente
 * aleatorio para no sincronizar los reintentos de todas las réplicas.
 */
public final class Reintentos {

    private static final Logger LOG = Logger.getLogger(Reintentos.class.getName());

    private final int maxReintentos;
    private final long esperaBaseMs;

    public Reintentos(int maxReintentos, long esperaBaseMs) {
        this.maxReintentos = maxReintentos;
        this.esperaBaseMs = esperaBaseMs;
    }

    public <T> T ejecutar(String descripcion, Supplier<T> operacion, Predicate<RuntimeException> esTransitorio) {
        int intento = 0;
        while (true) {
            try {
                return operacion.get();
            } catch (RuntimeException e) {
                if (intento >= maxReintentos || !esTransitorio.test(e)) {
                    throw e;
                }
                long espera = (esperaBaseMs << intento) + ThreadLocalRandom.current().nextLong(esperaBaseMs / 2 + 1);
                intento++;
                final int numero = intento;
                LOG.info(() -> "Reintento " + numero + "/" + maxReintentos + " de " + descripcion
                        + " en " + espera + " ms (" + e.getMessage() + ")");
                dormir(espera);
            }
        }
    }

    private static void dormir(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Reintento interrumpido", e);
        }
    }
}
