package com.opticafalcon.api.recursos;

import com.opticafalcon.api.Contexto;
import com.opticafalcon.api.resiliencia.CircuitBreaker;
import com.opticafalcon.api.supabase.SupabaseException;
import com.opticafalcon.api.util.Json;
import com.opticafalcon.api.util.Respuestas;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/**
 * Sondas de salud (patrón Health Endpoint Monitoring):
 *  - /api/health         liveness: la JVM y JAX-RS responden.
 *  - /api/health/ready   readiness: la réplica puede recibir tráfico. No depende de Supabase a
 *                        propósito: si la BD cae, las réplicas siguen sirviendo la caché y no se
 *                        retiran todas del balanceador a la vez (evita fallos en cascada).
 *  - /api/health/supabase estado real de la dependencia (para monitoreo y la demostración).
 */
@Path("health")
@Produces(MediaType.APPLICATION_JSON)
public class SaludResource {

    @GET
    public Response vivo() {
        return Respuestas.json(Response.Status.OK, Json.objeto("estado", "UP"));
    }

    @GET
    @Path("ready")
    public Response listo() {
        Contexto ctx = Contexto.get();
        return Respuestas.json(Response.Status.OK, Json.objeto(
                "estado", "READY",
                "instancia", ctx.config().instancia(),
                "circuito_supabase", ctx.supabase().circuito().estado().name()));
    }

    @GET
    @Path("supabase")
    public Response supabase() {
        Contexto ctx = Contexto.get();
        long inicio = System.nanoTime();
        try {
            String estado = ctx.supabase().rpc("estado_servicio");
            long ms = (System.nanoTime() - inicio) / 1_000_000;
            return Response.ok("{\"estado\":\"UP\",\"latencia_ms\":" + ms + ",\"detalle\":" + estado + "}").build();
        } catch (SupabaseException e) {
            return Respuestas.json(Response.Status.SERVICE_UNAVAILABLE, Json.objeto("estado", "DOWN", "error", e.getMessage()));
        } catch (CircuitBreaker.CircuitoAbiertoException e) {
            return Respuestas.json(Response.Status.SERVICE_UNAVAILABLE, Json.objeto("estado", "DOWN", "error", "Circuit breaker abierto"));
        }
    }
}
