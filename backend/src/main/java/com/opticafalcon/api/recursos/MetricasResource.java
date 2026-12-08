package com.opticafalcon.api.recursos;

import com.opticafalcon.api.Contexto;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Response;

/** Endpoint que Prometheus consulta cada 15 s en cada réplica. */
@Path("metrics")
public class MetricasResource {

    @GET
    @Produces("text/plain; version=0.0.4; charset=utf-8")
    public Response exportar() {
        return Response.ok(Contexto.get().metricas().exportar()).build();
    }
}
