package com.opticafalcon.api.recursos;

import com.opticafalcon.api.Contexto;
import com.opticafalcon.api.resiliencia.CacheConRespaldo;
import com.opticafalcon.api.resiliencia.CircuitBreaker;
import com.opticafalcon.api.supabase.SupabaseException;
import com.opticafalcon.api.util.Respuestas;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Optional;
import java.util.logging.Logger;

/**
 * Catálogo de productos leído desde la vista public.catalogo_publico de Supabase.
 * Flujo: caché fresca -> Supabase -> caché obsoleta -> 503 (Nginx sirve el respaldo estático).
 * La cabecera X-Fuente-Datos indica de dónde salió la respuesta.
 */
@Path("productos")
@Produces(MediaType.APPLICATION_JSON)
public class ProductoResource {

    private static final Logger LOG = Logger.getLogger(ProductoResource.class.getName());
    private static final String CONSULTA = "select=id,nombre,descripcion,categoria,segmento,precio_soles,stock,imagen_url&order=id.asc";

    @GET
    public Response listar() {
        Contexto ctx = Contexto.get();
        CacheConRespaldo<String> cache = ctx.cacheCatalogo();

        Optional<CacheConRespaldo.Entrada<String>> fresca = cache.fresca();
        if (fresca.isPresent()) {
            ctx.metricas().registrarCache("acierto");
            return catalogo(fresca.get().valor(), "cache");
        }
        ctx.metricas().registrarCache("fallo");

        try {
            String json = ctx.supabase().seleccionar("catalogo_publico", CONSULTA);
            cache.guardar(json);
            return catalogo(json, "supabase");
        } catch (SupabaseException | CircuitBreaker.CircuitoAbiertoException e) {
            Optional<CacheConRespaldo.Entrada<String>> obsoleta = cache.ultimaConocida();
            if (obsoleta.isPresent()) {
                ctx.metricas().registrarCache("obsoleta_servida");
                LOG.warning("Supabase no disponible; se sirve el catálogo en caché de " + obsoleta.get().obtenidoEn());
                return Response.fromResponse(catalogo(obsoleta.get().valor(), "cache-obsoleta"))
                        .header("Warning", "110 - \"Respuesta obsoleta: base de datos no disponible\"")
                        .build();
            }
            return Respuestas.error(Response.Status.SERVICE_UNAVAILABLE,
                    "Catálogo temporalmente no disponible. Inténtalo en unos segundos.");
        }
    }

    @GET
    @Path("{id: [0-9]{1,12}}")
    public Response obtener(@PathParam("id") long id) {
        try {
            String json = Contexto.get().supabase().seleccionar("catalogo_publico",
                    "select=id,nombre,descripcion,categoria,segmento,precio_soles,stock,imagen_url&id=eq." + id);
            String cuerpo = json.trim();
            if ("[]".equals(cuerpo)) {
                return Respuestas.error(Response.Status.NOT_FOUND, "Producto no encontrado.");
            }
            // PostgREST devuelve un arreglo; se responde el primer (único) elemento.
            return Response.ok(cuerpo.substring(1, cuerpo.length() - 1).trim())
                    .header("X-Fuente-Datos", "supabase").build();
        } catch (SupabaseException | CircuitBreaker.CircuitoAbiertoException e) {
            return Respuestas.error(Response.Status.SERVICE_UNAVAILABLE, "Producto temporalmente no disponible.");
        }
    }

    private static Response catalogo(String json, String fuente) {
        return Response.ok(json)
                .header("X-Fuente-Datos", fuente)
                .header("Cache-Control", "public, max-age=30")
                .build();
    }
}
