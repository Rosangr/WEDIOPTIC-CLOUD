package com.opticafalcon.api.recursos;

import com.opticafalcon.api.Contexto;
import com.opticafalcon.api.resiliencia.CircuitBreaker;
import com.opticafalcon.api.util.Json;
import com.opticafalcon.api.util.Respuestas;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.time.Duration;
import java.time.Instant;

/** Identifica la réplica que atendió la petición (sirve para mostrar el balanceo de carga). */
@Path("info")
@Produces(MediaType.APPLICATION_JSON)
public class InfoResource {

    @GET
    public Response info() {
        Contexto ctx = Contexto.get();
        CircuitBreaker cb = ctx.supabase().circuito();
        return Respuestas.json(Response.Status.OK, Json.objeto(
                "aplicacion", "Óptica Falcón API",
                "version", "2.0.0",
                "instancia", ctx.config().instancia(),
                "activa_desde", ctx.inicio().toString(),
                "uptime_segundos", Duration.between(ctx.inicio(), Instant.now()).getSeconds(),
                "circuito_supabase", cb.estado().name(),
                "fallos_consecutivos", cb.fallosConsecutivos(),
                "cache_catalogo", ctx.cacheCatalogo().ultimaConocida().map(e -> e.obtenidoEn().toString()).orElse(null),
                "caos_simulado", ctx.supabase().caosActivo()));
    }
}
