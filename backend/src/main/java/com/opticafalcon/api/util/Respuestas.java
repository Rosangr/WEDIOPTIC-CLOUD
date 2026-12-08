package com.opticafalcon.api.util;

import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Map;

/** Respuestas JSON uniformes para la API. */
public final class Respuestas {

    private Respuestas() {
    }

    public static Response json(Response.Status status, Object cuerpo) {
        return Response.status(status)
                .type(MediaType.APPLICATION_JSON_TYPE.withCharset("UTF-8"))
                .entity(Json.escribir(cuerpo))
                .build();
    }

    public static Response error(Response.Status status, String mensaje) {
        return json(status, Json.objeto("error", mensaje));
    }

    public static Response error(Response.Status status, String mensaje, Map<String, String> campos) {
        return json(status, Json.objeto("error", mensaje, "campos", campos));
    }
}
