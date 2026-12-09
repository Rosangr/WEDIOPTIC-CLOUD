package com.opticafalcon.api.validacion;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Valida y normaliza las solicitudes antes de enviarlas a Supabase.
 * Solo copia los campos permitidos (lista blanca) para cada tipo de solicitud.
 * Las mismas reglas existen como CHECK en la base de datos (defensa en profundidad).
 */
public final class Validador {

    public static final Set<String> TIPOS = Set.of("citas", "reparaciones", "pedidos", "suscripciones", "soporte");

    private static final Pattern CORREO = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern TELEFONO = Pattern.compile("^[0-9+ ()-]{6,20}$");
    /** Código de seguimiento de pedidos: OF- y 8 caracteres sin letras ambiguas (I, O, 0, 1). */
    public static final Pattern CODIGO_PEDIDO = Pattern.compile("^OF-[A-HJ-NP-Z2-9]{8}$");
    private static final int MAX_DIAS_ADELANTE = 180;

    /** Resultado de la validación: datos limpios o errores por campo. */
    public static final class Resultado {
        private final Map<String, Object> datos = new LinkedHashMap<>();
        private final Map<String, String> errores = new LinkedHashMap<>();

        public Map<String, Object> datos() { return datos; }
        public Map<String, String> errores() { return errores; }
        public boolean valido() { return errores.isEmpty(); }
    }

    private Validador() {
    }

    public static Resultado validar(String tipo, Map<String, Object> entrada, LocalDate hoy) {
        Resultado r = new Resultado();
        switch (tipo) {
            case "citas":
                texto(r, entrada, "nombre_paciente", 3, 120, true);
                correo(r, entrada);
                telefono(r, entrada);
                fecha(r, entrada, "fecha_cita", hoy);
                opcion(r, entrada, "turno", Set.of("MANANA", "TARDE", "NOCHE"), null);
                opcion(r, entrada, "idioma", Set.of("ES", "EN", "FR"), "ES");
                texto(r, entrada, "motivo", 0, 500, false);
                break;
            case "reparaciones":
                texto(r, entrada, "nombre_cliente", 3, 120, true);
                telefono(r, entrada);
                correo(r, entrada);
                texto(r, entrada, "producto", 2, 120, true);
                texto(r, entrada, "descripcion_falla", 10, 1000, true);
                fecha(r, entrada, "fecha_preferida", hoy);
                break;
            case "pedidos":
                texto(r, entrada, "nombre_cliente", 3, 120, true);
                telefono(r, entrada);
                correo(r, entrada);
                texto(r, entrada, "notas", 0, 500, false);
                codigoPedido(r, entrada);
                pago(r, entrada);
                items(r, entrada);
                break;
            case "suscripciones":
                correo(r, entrada);
                break;
            case "soporte":
                texto(r, entrada, "nombre", 3, 120, true);
                correo(r, entrada);
                opcion(r, entrada, "asunto", Set.of("PEDIDO", "PAGO", "CITA", "REPARACION", "CUENTA", "WEB", "OTRO"), null);
                texto(r, entrada, "mensaje", 10, 1500, true);
                String codigo = cadena(entrada, "codigo_pedido").toUpperCase();
                if (!codigo.isEmpty()) {
                    if (CODIGO_PEDIDO.matcher(codigo).matches()) {
                        r.datos.put("codigo_pedido", codigo);
                    } else {
                        r.errores.put("codigo_pedido", "Código de seguimiento inválido.");
                    }
                }
                break;
            default:
                throw new IllegalArgumentException("Tipo de solicitud desconocido: " + tipo);
        }
        return r;
    }

    private static String cadena(Map<String, Object> entrada, String campo) {
        Object v = entrada.get(campo);
        if (v == null) {
            return "";
        }
        return (v instanceof String ? (String) v : String.valueOf(v)).trim();
    }

    private static void texto(Resultado r, Map<String, Object> e, String campo, int min, int max, boolean requerido) {
        String v = cadena(e, campo);
        if (v.isEmpty()) {
            if (requerido) {
                r.errores.put(campo, "Este campo es obligatorio.");
            }
            return;
        }
        if (v.length() < min || v.length() > max) {
            r.errores.put(campo, "Debe tener entre " + min + " y " + max + " caracteres.");
            return;
        }
        r.datos.put(campo, v);
    }

    private static void correo(Resultado r, Map<String, Object> e) {
        String v = cadena(e, "correo").toLowerCase();
        if (v.length() > 150 || !CORREO.matcher(v).matches()) {
            r.errores.put("correo", "Ingresa un correo electrónico válido.");
            return;
        }
        r.datos.put("correo", v);
    }

    private static void telefono(Resultado r, Map<String, Object> e) {
        String v = cadena(e, "telefono");
        if (!TELEFONO.matcher(v).matches()) {
            r.errores.put("telefono", "Ingresa un teléfono válido (6 a 20 dígitos).");
            return;
        }
        r.datos.put("telefono", v);
    }

    private static void fecha(Resultado r, Map<String, Object> e, String campo, LocalDate hoy) {
        String v = cadena(e, campo);
        try {
            LocalDate fecha = LocalDate.parse(v);
            if (fecha.isBefore(hoy.plusDays(1)) || fecha.isAfter(hoy.plusDays(MAX_DIAS_ADELANTE))) {
                r.errores.put(campo, "Elige una fecha entre mañana y los próximos " + MAX_DIAS_ADELANTE + " días.");
                return;
            }
            r.datos.put(campo, fecha.toString());
        } catch (DateTimeParseException ex) {
            r.errores.put(campo, "Ingresa una fecha válida (AAAA-MM-DD).");
        }
    }

    private static void opcion(Resultado r, Map<String, Object> e, String campo, Set<String> permitidos, String defecto) {
        String v = cadena(e, campo).toUpperCase();
        if (v.isEmpty() && defecto != null) {
            r.datos.put(campo, defecto);
            return;
        }
        if (!permitidos.contains(v)) {
            r.errores.put(campo, "Selecciona una opción válida.");
            return;
        }
        r.datos.put(campo, v);
    }

    /**
     * Método de pago. Nunca se aceptan números de tarjeta: el detalle solo puede llevar
     * la marca y como máximo 4 dígitos seguidos (ej. "Visa •••• 4242").
     */
    private static void pago(Resultado r, Map<String, Object> e) {
        String metodo = cadena(e, "metodo_pago").toUpperCase();
        if (!Set.of("CREDITO", "DEBITO", "YAPE", "EFECTIVO").contains(metodo)) {
            r.errores.put("metodo_pago", "Elige un método de pago válido.");
            return;
        }
        String detalle = cadena(e, "pago_detalle");
        if (detalle.length() > 40 || Pattern.compile("[0-9]{5,}").matcher(detalle).find()) {
            r.errores.put("pago_detalle", "Detalle de pago no permitido.");
            return;
        }
        r.datos.put("metodo_pago", metodo);
        if (!detalle.isEmpty() && !"EFECTIVO".equals(metodo)) {
            r.datos.put("pago_detalle", detalle);
        }
        r.datos.put("estado_pago", "EFECTIVO".equals(metodo) ? "PENDIENTE" : "PAGADO");
    }

    private static void codigoPedido(Resultado r, Map<String, Object> e) {
        String v = cadena(e, "codigo_seguimiento").toUpperCase();
        if (!CODIGO_PEDIDO.matcher(v).matches()) {
            r.errores.put("codigo_seguimiento", "Código de seguimiento inválido.");
            return;
        }
        r.datos.put("codigo_seguimiento", v);
    }

    /** Valida las líneas del pedido y recalcula el total en el servidor. */
    private static void items(Resultado r, Map<String, Object> e) {
        Object bruto = e.get("items");
        if (!(bruto instanceof List) || ((List<?>) bruto).isEmpty() || ((List<?>) bruto).size() > 50) {
            r.errores.put("items", "El pedido debe tener entre 1 y 50 productos.");
            return;
        }
        List<Map<String, Object>> limpios = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (Object o : (List<?>) bruto) {
            if (!(o instanceof Map)) {
                r.errores.put("items", "Formato de producto inválido.");
                return;
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> item = (Map<String, Object>) o;
            String id = cadena(item, "id");
            String nombre = cadena(item, "nombre");
            BigDecimal cantidad = numero(item.get("cantidad"));
            BigDecimal precio = numero(item.get("precio_soles"));
            if (id.isEmpty() || id.length() > 40 || nombre.isEmpty() || nombre.length() > 120
                    || cantidad == null || cantidad.signum() <= 0 || cantidad.stripTrailingZeros().scale() > 0
                    || cantidad.compareTo(BigDecimal.valueOf(20)) > 0
                    || precio == null || precio.signum() < 0 || precio.compareTo(BigDecimal.valueOf(100000)) > 0) {
                r.errores.put("items", "Revisa los productos del carrito (cantidad de 1 a 20 por producto).");
                return;
            }
            Map<String, Object> limpio = new LinkedHashMap<>();
            limpio.put("id", id);
            limpio.put("nombre", nombre);
            limpio.put("cantidad", cantidad.intValueExact());
            limpio.put("precio_soles", precio.setScale(2, RoundingMode.HALF_UP));
            limpios.add(limpio);
            total = total.add(precio.multiply(cantidad));
        }
        r.datos.put("items", limpios);
        r.datos.put("total_soles", total.setScale(2, RoundingMode.HALF_UP));
    }

    private static BigDecimal numero(Object v) {
        if (v instanceof BigDecimal) {
            return (BigDecimal) v;
        }
        if (v instanceof Number) {
            return new BigDecimal(v.toString());
        }
        if (v instanceof String) {
            try {
                return new BigDecimal(((String) v).trim());
            } catch (NumberFormatException ex) {
                return null;
            }
        }
        return null;
    }
}
