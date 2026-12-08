package com.opticafalcon.api.metricas;

import com.opticafalcon.api.Contexto;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.ext.Provider;
import java.util.UUID;
import java.util.logging.Logger;

/**
 * Filtro transversal: mide cada petición, añade cabeceras de trazabilidad
 * (X-Instancia para ver el balanceo, X-Request-Id para correlacionar logs)
 * y escribe una línea de log por petición (recogida por Alloy/Loki).
 */
@Provider
public class FiltroMetricas implements ContainerRequestFilter, ContainerResponseFilter {

    private static final Logger LOG = Logger.getLogger("optica.acceso");
    private static final String INICIO = "optica.inicio";
    private static final String REQUEST_ID = "optica.requestId";

    @Override
    public void filter(ContainerRequestContext request) {
        request.setProperty(INICIO, System.nanoTime());
        String id = request.getHeaderString("X-Request-Id");
        request.setProperty(REQUEST_ID, id == null || id.isBlank() || id.length() > 64 ? UUID.randomUUID().toString() : id);
        Contexto.get().metricas().inicioPeticion();
    }

    @Override
    public void filter(ContainerRequestContext request, ContainerResponseContext response) {
        Object inicio = request.getProperty(INICIO);
        if (!(inicio instanceof Long)) {
            return;
        }
        double segundos = (System.nanoTime() - (Long) inicio) / 1_000_000_000.0;
        int status = response.getStatus();
        String ruta = status == 404 ? "/no_encontrada" : normalizar(request.getUriInfo().getPath());
        String metodo = request.getMethod();
        Contexto ctx = Contexto.get();
        ctx.metricas().finPeticion(metodo, ruta, status, segundos);

        response.getHeaders().putSingle("X-Instancia", ctx.config().instancia());
        response.getHeaders().putSingle("X-Request-Id", String.valueOf(request.getProperty(REQUEST_ID)));
        if (!response.getHeaders().containsKey("Cache-Control")) {
            response.getHeaders().putSingle("Cache-Control", "no-store");
        }
        if (!"/metrics".equals(ruta)) {
            LOG.info(() -> String.format("acceso metodo=%s ruta=%s status=%d ms=%.1f instancia=%s request_id=%s",
                    metodo, ruta, status, segundos * 1000, ctx.config().instancia(), request.getProperty(REQUEST_ID)));
        }
    }

    /** Agrupa rutas con identificadores (/productos/12 -> /productos/{id}) para no disparar la cardinalidad. */
    static String normalizar(String ruta) {
        String r = ruta.startsWith("/") ? ruta : "/" + ruta;
        r = r.replaceAll("/[0-9]+(?=/|$)", "/{id}");
        return r.length() > 60 ? r.substring(0, 60) : r;
    }
}
