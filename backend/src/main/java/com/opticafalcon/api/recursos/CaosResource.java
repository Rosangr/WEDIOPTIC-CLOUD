package com.opticafalcon.api.recursos;

import com.opticafalcon.api.Contexto;
import com.opticafalcon.api.util.Json;
import com.opticafalcon.api.util.Respuestas;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/**
 * Ingeniería del caos para la sustentación (solo si DEMO_CAOS_HABILITADO=true):
 *  - POST /api/caos/supabase?activo=true  simula la caída de Supabase en ESTA réplica.
 *  - GET  /api/caos/cpu?ms=300            consume CPU para probar el autoescalado (HPA).
 */
@Path("caos")
@Produces(MediaType.APPLICATION_JSON)
public class CaosResource {

    @POST
    @Path("supabase")
    public Response simularCaida(@QueryParam("activo") boolean activo) {
        Contexto ctx = Contexto.get();
        if (!ctx.config().caosHabilitado()) {
            return Respuestas.error(Response.Status.FORBIDDEN, "Modo demostración deshabilitado.");
        }
        ctx.supabase().activarCaos(activo);
        if (activo) {
            ctx.cacheCatalogo().invalidarFrescura();
        }
        return Respuestas.json(Response.Status.OK, Json.objeto("instancia", ctx.config().instancia(), "caida_simulada", activo));
    }

    @GET
    @Path("cpu")
    public Response consumirCpu(@QueryParam("ms") int ms) {
        Contexto ctx = Contexto.get();
        if (!ctx.config().caosHabilitado()) {
            return Respuestas.error(Response.Status.FORBIDDEN, "Modo demostración deshabilitado.");
        }
        long limite = System.nanoTime() + Math.min(Math.max(ms, 10), 2000) * 1_000_000L;
        double x = 0;
        while (System.nanoTime() < limite) {
            x += Math.sqrt(x + 1);
        }
        return Respuestas.json(Response.Status.OK, Json.objeto("instancia", ctx.config().instancia(), "trabajo", x > 0));
    }
}
