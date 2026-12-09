package com.opticafalcon.api.recursos;

import com.opticafalcon.api.Contexto;
import com.opticafalcon.api.resiliencia.CircuitBreaker;
import com.opticafalcon.api.supabase.SupabaseException;
import com.opticafalcon.api.util.Json;
import com.opticafalcon.api.util.Respuestas;
import com.opticafalcon.api.validacion.Validador;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Locale;

/** Seguimiento de un pedido por su código: GET /api/seguimiento/OF-XXXXXXXX */
@Path("seguimiento")
@Produces(MediaType.APPLICATION_JSON)
public class SeguimientoResource {

    @GET
    @Path("{codigo}")
    public Response consultar(@PathParam("codigo") String codigo) {
        String limpio = codigo == null ? "" : codigo.trim().toUpperCase(Locale.ROOT);
        if (!Validador.CODIGO_PEDIDO.matcher(limpio).matches()) {
            return Respuestas.error(Response.Status.BAD_REQUEST, "Código de seguimiento inválido.");
        }
        try {
            String json = Contexto.get().supabase().rpc("consultar_pedido",
                    Json.escribir(Json.objeto("p_codigo", limpio))).trim();
            if (json.isEmpty() || "null".equals(json)) {
                return Respuestas.error(Response.Status.NOT_FOUND, "No encontramos un pedido con ese código.");
            }
            return Response.ok(json).header("X-Fuente-Datos", "supabase").build();
        } catch (SupabaseException | CircuitBreaker.CircuitoAbiertoException e) {
            return Respuestas.error(Response.Status.SERVICE_UNAVAILABLE, "El seguimiento no está disponible en este momento.");
        }
    }
}
