package com.opticafalcon.api.recursos;

import com.opticafalcon.api.Contexto;
import com.opticafalcon.api.resiliencia.CircuitBreaker;
import com.opticafalcon.api.supabase.SupabaseException;
import com.opticafalcon.api.util.Json;
import com.opticafalcon.api.util.Respuestas;
import com.opticafalcon.api.validacion.Validador;
import jakarta.json.JsonException;
import jakarta.json.JsonReader;
import jakarta.json.JsonValue;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.io.StringReader;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import java.util.logging.Logger;

/**
 * Registra solicitudes de clientes en Supabase:
 * POST /api/citas, /api/reparaciones, /api/pedidos y /api/suscripciones.
 */
@Path("{tipo: citas|reparaciones|pedidos|suscripciones|soporte}")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class SolicitudResource {

    private static final Logger LOG = Logger.getLogger(SolicitudResource.class.getName());
    private static final ZoneId LIMA = ZoneId.of("America/Lima");
    private static final int MAX_BYTES = 32 * 1024;

    private static final Map<String, String> TABLAS = Map.of(
            "citas", "citas_visuales",
            "reparaciones", "reparaciones",
            "pedidos", "pedidos",
            "suscripciones", "suscriptores",
            "soporte", "mensajes_soporte");

    private static final Map<String, String> MENSAJES = Map.of(
            "citas", "Solicitud de examen visual registrada.",
            "reparaciones", "Solicitud de reparación registrada.",
            "pedidos", "Pedido registrado.",
            "suscripciones", "Suscripción registrada.",
            "soporte", "Mensaje enviado a soporte técnico.");

    @POST
    public Response registrar(@PathParam("tipo") String tipo,
                              @HeaderParam("Authorization") String autorizacion,
                              String cuerpo) {
        if (cuerpo == null || cuerpo.isBlank()) {
            return Respuestas.error(Response.Status.BAD_REQUEST, "El cuerpo de la solicitud está vacío.");
        }
        if (cuerpo.length() > MAX_BYTES) {
            return Respuestas.error(Response.Status.REQUEST_ENTITY_TOO_LARGE, "La solicitud es demasiado grande.");
        }

        Map<String, Object> entrada;
        try (JsonReader reader = jakarta.json.Json.createReader(new StringReader(cuerpo))) {
            JsonValue valor = reader.readValue();
            if (valor.getValueType() != JsonValue.ValueType.OBJECT) {
                return Respuestas.error(Response.Status.BAD_REQUEST, "Se esperaba un objeto JSON.");
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> mapa = (Map<String, Object>) Json.aJava(valor);
            entrada = mapa;
        } catch (JsonException | IllegalStateException e) {
            return Respuestas.error(Response.Status.BAD_REQUEST, "JSON inválido.");
        }

        Validador.Resultado resultado = Validador.validar(tipo, entrada, LocalDate.now(LIMA));
        if (!resultado.valido()) {
            return Respuestas.error(Response.Status.BAD_REQUEST, "Revisa los datos enviados.", resultado.errores());
        }

        Contexto ctx = Contexto.get();
        try {
            String token = autorizacion != null && autorizacion.startsWith("Bearer ") ? autorizacion.substring(7).trim() : null;
            ctx.supabase().insertar(TABLAS.get(tipo), Json.escribir(resultado.datos()), token);
        } catch (SupabaseException e) {
            if ("suscripciones".equals(tipo) && e.esConflicto()) {
                return Respuestas.json(Response.Status.OK, Json.objeto("ok", true, "mensaje", "Este correo ya estaba suscrito."));
            }
            if (!e.esFalloDeDependencia()) {
                LOG.warning("Supabase rechazó la solicitud " + tipo + ": " + e.getMessage());
                return Respuestas.error(Response.Status.BAD_REQUEST, "La base de datos rechazó los datos enviados.");
            }
            return noDisponible();
        } catch (CircuitBreaker.CircuitoAbiertoException e) {
            return noDisponible();
        }

        ctx.metricas().registrarSolicitud(tipo);
        Map<String, Object> respuesta = Json.objeto("ok", true, "mensaje", MENSAJES.get(tipo));
        if ("pedidos".equals(tipo)) {
            respuesta.put("codigo", resultado.datos().get("codigo_seguimiento"));
            respuesta.put("total_soles", resultado.datos().get("total_soles"));
        }
        return Respuestas.json(Response.Status.CREATED, respuesta);
    }

    private static Response noDisponible() {
        return Response.fromResponse(Respuestas.error(Response.Status.SERVICE_UNAVAILABLE,
                        "No pudimos registrar tu solicitud en este momento. Inténtalo en unos minutos."))
                .header("Retry-After", "30")
                .build();
    }
}
