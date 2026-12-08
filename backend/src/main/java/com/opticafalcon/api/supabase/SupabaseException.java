package com.opticafalcon.api.supabase;

/** Error al comunicarse con Supabase. {@code status} es 0 cuando no hubo respuesta HTTP. */
public class SupabaseException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    private final int status;
    private final boolean sinRespuesta;

    public SupabaseException(String mensaje, int status, Throwable causa) {
        super(mensaje, causa);
        this.status = status;
        this.sinRespuesta = status == 0;
    }

    public SupabaseException(String mensaje, int status) {
        this(mensaje, status, null);
    }

    public int status() {
        return status;
    }

    /** Fallo de la dependencia (red, timeout o 5xx): cuenta para el circuit breaker. */
    public boolean esFalloDeDependencia() {
        return sinRespuesta || status >= 500 || status == 429;
    }

    /** Fallo que vale la pena reintentar en operaciones idempotentes. */
    public boolean esTransitorio() {
        return sinRespuesta || status == 429 || status == 502 || status == 503 || status == 504;
    }

    /** Conflicto de clave única (por ejemplo, correo ya suscrito). */
    public boolean esConflicto() {
        return status == 409;
    }
}
